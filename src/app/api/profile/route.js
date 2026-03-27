import { NextResponse } from "next/server";
import { createRouteHandlerSupabaseClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { normalizePlan } from "@/lib/entitlements";

async function fetchExistingProfile(userId) {
  const profileQuery = await supabaseAdmin
    .from("users")
    .select("plan, full_name, email, avatar_url, policies_used")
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
    .select("plan, full_name, email, avatar_url")
    .eq("id", userId)
    .maybeSingle();

  if (fallbackQuery.error) {
    return fallbackQuery;
  }

  return {
    data: {
      ...fallbackQuery.data,
      policies_used: 0,
    },
    error: null,
  };
}

export async function GET() {
  try {
    const supabase = await createRouteHandlerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError) {
      console.error("Profile auth error:", authError.message);
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const { data: existingProfile, error: existingProfileError } = await fetchExistingProfile(user.id);

    if (existingProfileError) {
      console.error("Profile fetch error:", existingProfileError.message);
      return NextResponse.json(
        { success: false, error: "Failed to load profile." },
        { status: 500 }
      );
    }

    const upsertPayload = {
      id: user.id,
      plan: normalizePlan(existingProfile?.plan),
      full_name: user.user_metadata?.full_name || existingProfile?.full_name || null,
      email: user.email || existingProfile?.email || null,
      avatar_url: user.user_metadata?.avatar_url || existingProfile?.avatar_url || null,
      ...(existingProfile?.policies_used !== undefined
        ? { policies_used: existingProfile?.policies_used || 0 }
        : {}),
    };

    const { data: profile, error } = await supabaseAdmin
      .from("users")
      .upsert(upsertPayload, { onConflict: "id" })
      .select("*")
      .single();

    if (error) {
      console.error("Profile upsert error:", error.message);
      return NextResponse.json(
        { success: false, error: "Failed to load profile." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      profile: {
        ...profile,
        plan: normalizePlan(profile?.plan),
      },
    });
  } catch (error) {
    console.error("Profile route error:", error.message);
    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const supabase = await createRouteHandlerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
    }

    const body = await request.json();
    const nextPlan = normalizePlan(body?.plan);

    const { data: profile, error } = await supabaseAdmin
      .from("users")
      .update({ plan: nextPlan })
      .eq("id", user.id)
      .select("*")
      .single();

    if (error) {
      console.error("Profile plan update error:", error.message);
      return NextResponse.json(
        { success: false, error: "Failed to update plan." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      profile: {
        ...profile,
        plan: normalizePlan(profile?.plan),
      },
    });
  } catch (error) {
    console.error("Profile patch error:", error.message);
    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}
