import { NextResponse } from "next/server";
import { createRouteHandlerSupabaseClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  getCurrentMonthRange,
  getPlanLimits,
  getQuotaMessage,
  getRemainingGenerations,
} from "@/lib/quota";

export async function GET() {
  try {
    const supabase = await createRouteHandlerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Authentication required." },
        { status: 401 }
      );
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("users")
      .select("plan")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Usage profile fetch error:", profileError.message);
      return NextResponse.json(
        { success: false, error: "Failed to load usage profile." },
        { status: 500 }
      );
    }

    const plan = profile?.plan || "free";
    const limits = getPlanLimits(plan);
    let usageCount = 0;

    if (limits.lifetime !== null || limits.monthly !== null) {
      let usageQuery = supabaseAdmin
        .from("usage_events")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("event_type", "policy_generation");

      if (limits.monthly !== null) {
        const { startIso, endIso } = getCurrentMonthRange();
        usageQuery = usageQuery.gte("created_at", startIso).lt("created_at", endIso);
      }

      const { count, error: usageError } = await usageQuery;

      if (usageError) {
        console.error("Usage count error:", usageError.message);
        return NextResponse.json(
          { success: false, error: "Failed to count usage events." },
          { status: 500 }
        );
      }

      usageCount = count || 0;
    }

    return NextResponse.json({
      success: true,
      usage: {
        plan,
        limits,
        used: usageCount,
        remaining: getRemainingGenerations(plan, usageCount),
        message: getQuotaMessage(plan),
      },
    });
  } catch (error) {
    console.error("Usage route error:", error.message);
    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}
