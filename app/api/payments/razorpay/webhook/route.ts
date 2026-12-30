import { NextResponse, type NextRequest } from "next/server";
import { isRazorpayConfigured, razorpayWebhookSecret } from "@/lib/env";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";

type RazorpayWebhookPayload = {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
      };
    };
  };
};

/**
 * Server-to-server confirmation for Razorpay payments. The checkout callback
 * verifies payments too; this webhook makes fulfillment resilient if the
 * customer closes the tab before the callback fires.
 */
export async function POST(request: NextRequest) {
  if (!isRazorpayConfigured() || !razorpayWebhookSecret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: RazorpayWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "Server not configured" }, { status: 503 });
  }

  const entity = payload.payload?.payment?.entity;
  if (!entity?.order_id) {
    return NextResponse.json({ received: true });
  }

  const { data: orderRow } = await admin
    .from("orders")
    .select("id, amount_inr, payment_status")
    .eq("razorpay_order_id", entity.order_id)
    .maybeSingle();

  if (!orderRow) {
    return NextResponse.json({ received: true });
  }

  const now = new Date().toISOString();
  const expectedPaise = (orderRow.amount_inr as number) * 100;

  if (
    (payload.event === "payment.captured" || payload.event === "order.paid") &&
    entity.amount === expectedPaise &&
    entity.currency === "INR" &&
    entity.id
  ) {
    if (orderRow.payment_status !== "paid") {
      await admin
        .from("orders")
        .update({
          payment_status: "paid",
          razorpay_payment_id: entity.id,
          paid_at: now,
          updated_at: now,
        })
        .eq("id", orderRow.id)
        .neq("payment_status", "paid");
    }
  } else if (payload.event === "payment.failed" && orderRow.payment_status !== "paid") {
    await admin
      .from("orders")
      .update({ payment_status: "failed", updated_at: now })
      .eq("id", orderRow.id)
      .eq("payment_status", "created");
  }

  return NextResponse.json({ received: true });
}
