import { NextResponse } from "next/server";
import { createRouteHandlerSupabaseClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(request) {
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

    const body = await request.json();
    const { policy_type, product_name, input_data, policy_text } = body;

    if (!policy_type || !policy_text) {
      return NextResponse.json(
        {
          success: false,
          error: "policy_type and policy_text are required.",
        },
        { status: 400 }
      );
    }

    const { data: savedPolicy, error } = await supabaseAdmin
      .from("policies")
      .insert([
        {
          user_id: user.id,
          policy_type,
          product_name,
          input_data,
          policy_text,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error.message);
      return NextResponse.json(
        { success: false, error: "Failed to save policy." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, policy: savedPolicy });
  } catch (error) {
    console.error("Save policy error:", error.message);
    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}

export async function GET(request) {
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

    const requestUrl = new URL(request.url);
    const requestedUserId = requestUrl.searchParams.get("userId");

    if (requestedUserId && requestedUserId !== user.id) {
      return NextResponse.json(
        { success: false, error: "You can only fetch your own policies." },
        { status: 403 }
      );
    }

    const { data: policies, error } = await supabaseAdmin
      .from("policies")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Supabase fetch error:", error.message);
      return NextResponse.json(
        { success: false, error: "Failed to fetch policies." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, policies });
  } catch (error) {
    console.error("Fetch policies error:", error.message);
    return NextResponse.json(
      { success: false, error: "Internal server error." },
      { status: 500 }
    );
  }
}
