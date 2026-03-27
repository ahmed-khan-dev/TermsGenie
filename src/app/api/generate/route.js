import { NextResponse } from "next/server";
import { buildPolicyPrompt } from "@/lib/policy-config";
import { createRouteHandlerSupabaseClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getCurrentMonthRange, getPlanLimits, getQuotaMessage, getRemainingGenerations } from "@/lib/quota";

const DEFAULT_MODELS = [
  "openrouter/free",
  "google/gemma-3-27b-it",
  "stepfun/step-3.5-flash",
  "arcee-ai/trinity-large-preview",
  "nvidia/nemotron-3-super",
];

const ALLOWED_MODELS = new Set(DEFAULT_MODELS);

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getCandidateModels() {
  const configured = process.env.OPENROUTER_MODELS
    ?.split(",")
    .map((model) => model.trim())
    .filter((model) => Boolean(model) && ALLOWED_MODELS.has(model));

  return configured?.length ? configured : DEFAULT_MODELS;
}

function getErrorMessage(errorData) {
  return (
    errorData?.error?.message ||
    errorData?.message ||
    errorData?.detail ||
    "Provider returned error"
  );
}

function shouldRetry(status) {
  return status === 408 || status === 429 || status >= 500;
}

function isAcceptablePolicyOutput(policyType, policyText) {
  if (!policyText) {
    return false;
  }

  const normalized = policyText.trim();
  if (normalized.length < 900) {
    return false;
  }

  if (!/\n?\d+\.\s+[A-Z]/.test(normalized)) {
    return false;
  }

  if (/\[(company|date|email|address)\]/i.test(normalized) || /TBD|placeholder/i.test(normalized)) {
    return false;
  }

  const requiredSections = {
    "Terms of Service": ["Acceptance of Terms", "Limitation of Liability", "Contact Information"],
    "Privacy Policy": ["Information We Collect", "How We Use Information", "Contact Information"],
  };

  const mustInclude = requiredSections[policyType] || ["Contact Information"];
  return mustInclude.every((section) => normalized.toLowerCase().includes(section.toLowerCase()));
}

function appendWatermark(policyText) {
  return `${policyText}\n\n---\nGenerated with TermsGenie Free. Upgrade to Starter to remove this watermark and unlock PDF downloads.`;
}

async function fetchUserPlanProfile(userId) {
  const profileQuery = await supabaseAdmin
    .from("users")
    .select("plan, policies_used")
    .eq("id", userId)
    .maybeSingle();

  if (!profileQuery.error) {
    return profileQuery;
  }

  if (!profileQuery.error.message?.includes("policies_used")) {
    return profileQuery;
  }

  const fallbackQuery = await supabaseAdmin
    .from("users")
    .select("plan")
    .eq("id", userId)
    .maybeSingle();

  if (fallbackQuery.error) {
    return fallbackQuery;
  }

  return {
    data: {
      ...fallbackQuery.data,
      policies_used: null,
    },
    error: null,
  };
}

async function updatePoliciesUsed(userId, nextCount) {
  const { error } = await supabaseAdmin
    .from("users")
    .update({ policies_used: nextCount })
    .eq("id", userId);

  if (error && !error.message?.includes("policies_used")) {
    console.error("Policies used update error:", error.message);
  }
}

async function countUsageEvents(userId, range = null) {
  let usageQuery = supabaseAdmin
    .from("usage_events")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("event_type", "policy_generation");

  if (range) {
    usageQuery = usageQuery.gte("created_at", range.startIso).lt("created_at", range.endIso);
  }

  return usageQuery;
}

export async function POST(request) {
  try {
    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        { success: false, error: "OPENROUTER_API_KEY is not configured." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const {
      productName,
      productDescription,
      productType,
      collectsUserData,
      handlesPayments,
      country,
      contactEmail,
      companyName,
      policyType,
    } = body;

    if (!productName || !policyType) {
      return NextResponse.json(
        { success: false, error: "productName and policyType are required." },
        { status: 400 }
      );
    }

    const supabase = await createRouteHandlerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let activePlan = "free";
    let lifetimeUsage = 0;

    if (user) {
      const { data: profile, error: profileError } = await fetchUserPlanProfile(user.id);

      if (profileError) {
        console.error("Usage profile fetch error:", profileError.message);
        return NextResponse.json(
          { success: false, error: "Failed to verify usage limits." },
          { status: 500 }
        );
      }

      activePlan = profile?.plan || "free";
      const limits = getPlanLimits(activePlan);
      lifetimeUsage = profile?.policies_used ?? 0;

      if (profile?.policies_used === null) {
        const { count, error: lifetimeUsageError } = await countUsageEvents(user.id);

        if (lifetimeUsageError) {
          console.error("Lifetime usage count error:", lifetimeUsageError.message);
          return NextResponse.json(
            {
              success: false,
              error:
                "Usage tracking is not available yet. Create the usage_events table before enforcing plan limits.",
            },
            { status: 500 }
          );
        }

        lifetimeUsage = count || 0;
      }

      if (limits.lifetime !== null) {
        const remaining = getRemainingGenerations(activePlan, lifetimeUsage);
        if (remaining === 0) {
          return NextResponse.json(
            { success: false, error: getQuotaMessage(activePlan) },
            { status: 403 }
          );
        }
      }

      if (limits.monthly !== null) {
        const { startIso, endIso } = getCurrentMonthRange();
        const { count, error: usageError } = await countUsageEvents(user.id, {
          startIso,
          endIso,
        });

        if (usageError) {
          console.error("Usage count error:", usageError.message);
          return NextResponse.json(
            {
              success: false,
              error:
                "Usage tracking is not available yet. Create the usage_events table before enforcing plan limits.",
            },
            { status: 500 }
          );
        }

        const remaining = getRemainingGenerations(activePlan, count || 0);
        if (remaining === 0) {
          return NextResponse.json(
            { success: false, error: getQuotaMessage(activePlan) },
            { status: 403 }
          );
        }
      }
    }

    const userPrompt = buildPolicyPrompt({
      productName,
      productDescription,
      productType,
      collectsUserData,
      handlesPayments,
      country,
      contactEmail,
      companyName,
      policyType,
    });

    let lastError = null;
    const models = getCandidateModels();

    for (const model of models) {
      try {
        console.log(`Trying model: ${model}`);

        const response = await fetch(
          "https://openrouter.ai/api/v1/chat/completions",
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
              "Content-Type": "application/json",
              "HTTP-Referer": "https://termsgenie.com",
              "X-Title": "TermsGenie",
            },
            body: JSON.stringify({
              model,
              messages: [
                {
                  role: "system",
                  content:
                    "You write polished legal policy drafts for software companies. Return only the completed document text with numbered sections.",
                },
                { role: "user", content: userPrompt },
              ],
            }),
          }
        );

        if (response.ok) {
          const data = await response.json();
          const rawPolicy = data.choices?.[0]?.message?.content;

          if (rawPolicy && isAcceptablePolicyOutput(policyType, rawPolicy)) {
            const policyContent =
              activePlan === "free"
                ? appendWatermark(rawPolicy)
                : rawPolicy;

            if (user) {
              const { error: usageInsertError } = await supabaseAdmin
                .from("usage_events")
                .insert([
                  {
                    user_id: user.id,
                    event_type: "policy_generation",
                  },
                ]);

              if (usageInsertError) {
                console.error("Usage insert error:", usageInsertError.message);
              }

              await updatePoliciesUsed(user.id, lifetimeUsage + 1);
            }

            console.log(`Success with model: ${model}`);
            return NextResponse.json({
              success: true,
              policy: policyContent,
              plan: activePlan,
              model,
            });
          }

          lastError = {
            model,
            message: "Model returned low-quality output.",
          };
          console.warn(`Model ${model} returned low-quality output. Trying next fallback.`);
          continue;
        }

        const errorData = await response.json().catch(() => ({}));
        const providerMessage = getErrorMessage(errorData);
        lastError = {
          model,
          status: response.status,
          message: providerMessage,
        };
        console.error(
          `Model ${model} failed (${response.status}):`,
          providerMessage
        );

        if (shouldRetry(response.status)) {
          await delay(750);
        }
      } catch (err) {
        lastError = { model, message: err.message };
        console.error(`Model ${model} threw:`, err.message);
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: "All AI models are currently busy. Please try again in a few seconds.",
        details: lastError,
      },
      { status: 502 }
    );
  } catch (error) {
    console.error("Generate error:", error.message);
    return NextResponse.json(
      { success: false, error: "Failed to generate policy. Please try again." },
      { status: 500 }
    );
  }
}
