import { NextResponse } from "next/server";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) {
    console.error("POLAR_WEBHOOK_SECRET is not set");
    return false;
  }

  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(rawBody);
  const expectedSignature = hmac.digest("hex");

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

function getPlanFromSubscription(subscription) {
  const productName = (
    subscription?.product?.name ||
    subscription?.tier?.name ||
    ""
  ).toLowerCase();

  if (productName.includes("pro")) return "pro";
  if (productName.includes("starter")) return "starter";
  return "starter";
}

export async function POST(request) {
  try {
    const signature =
      request.headers.get("webhook-signature") ||
      request.headers.get("x-polar-signature") ||
      "";

    // Read the raw body as text for signature verification
    const rawBody = await request.text();

    if (process.env.POLAR_WEBHOOK_SECRET) {
      if (!verifyWebhookSignature(rawBody, signature)) {
        console.error("Webhook signature verification failed");
        return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody);
    const { type, data } = payload;

    console.log(`Polar webhook received: ${type}`);

    switch (type) {
      case "subscription.created": {
        const plan = getPlanFromSubscription(data);
        const userId = data.metadata?.user_id || data.user?.id;

        if (!userId) {
          console.error("No user_id found in subscription.created payload");
          return NextResponse.json({ error: "Missing user_id" }, { status: 400 });
        }

        const { error: userError } = await supabaseAdmin
          .from("users")
          .update({ plan })
          .eq("id", userId);

        if (userError) console.error("Error updating user plan:", userError.message);

        const { error: subError } = await supabaseAdmin
          .from("subscriptions")
          .insert([
            {
              user_id: userId,
              polar_subscription_id: data.id,
              plan,
              status: "active",
            },
          ]);

        if (subError) console.error("Error inserting subscription:", subError.message);

        console.log(`User ${userId} subscribed to ${plan} plan`);
        break;
      }

      case "subscription.updated": {
        const plan = getPlanFromSubscription(data);
        const userId = data.metadata?.user_id || data.user?.id;

        if (!userId) {
          console.error("No user_id found in subscription.updated payload");
          return NextResponse.json({ error: "Missing user_id" }, { status: 400 });
        }

        const { error: userError } = await supabaseAdmin
          .from("users")
          .update({ plan })
          .eq("id", userId);

        if (userError) console.error("Error updating user plan:", userError.message);

        const { error: subError } = await supabaseAdmin
          .from("subscriptions")
          .update({ plan, status: data.status || "active" })
          .eq("polar_subscription_id", data.id);

        if (subError) console.error("Error updating subscription:", subError.message);

        console.log(`User ${userId} plan updated to ${plan}`);
        break;
      }

      case "subscription.canceled": {
        const userId = data.metadata?.user_id || data.user?.id;

        if (!userId) {
          console.error("No user_id found in subscription.canceled payload");
          return NextResponse.json({ error: "Missing user_id" }, { status: 400 });
        }

        const { error: userError } = await supabaseAdmin
          .from("users")
          .update({ plan: "free" })
          .eq("id", userId);

        if (userError) console.error("Error downgrading user:", userError.message);

        const { error: subError } = await supabaseAdmin
          .from("subscriptions")
          .update({ plan: "free", status: "canceled" })
          .eq("polar_subscription_id", data.id);

        if (subError) console.error("Error updating subscription:", subError.message);

        console.log(`User ${userId} downgraded to free`);
        break;
      }

      default:
        console.log(`Unhandled webhook event: ${type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook error:", error.message);
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
