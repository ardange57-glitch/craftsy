import crypto from "node:crypto";
import {
  razorpayKeyId,
  razorpayKeySecret,
  razorpayWebhookSecret,
} from "@/lib/env";

const RAZORPAY_API = "https://api.razorpay.com/v1";

export type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  receipt?: string;
};

export type RazorpayPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
};

function authHeader() {
  return `Basic ${Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString("base64")}`;
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ ok: true; order: RazorpayOrder } | { ok: false; error: string }> {
  try {
    const response = await fetch(`${RAZORPAY_API}/orders`, {
      method: "POST",
      headers: {
        Authorization: authHeader(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        currency: "INR",
        receipt: params.receipt,
        notes: params.notes ?? {},
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("[v0] Razorpay order failed", response.status, detail.slice(0, 300));
      return {
        ok: false,
        error: "Could not start the payment right now. Please try again in a moment.",
      };
    }

    const order = (await response.json()) as RazorpayOrder;
    return { ok: true, order };
  } catch (error) {
    console.error("[v0] Razorpay order request error", error);
    return {
      ok: false,
      error: "Could not reach the payment provider. Please check your connection and retry.",
    };
  }
}

export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPayment | null> {
  try {
    const response = await fetch(`${RAZORPAY_API}/payments/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: authHeader() },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as RazorpayPayment;
  } catch {
    return null;
  }
}

/** Full refund for a captured payment. Returns ok only on a confirmed refund. */
export async function refundRazorpayPayment(params: {
  paymentId: string;
  amountPaise: number;
  notes?: Record<string, string>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const response = await fetch(
      `${RAZORPAY_API}/payments/${encodeURIComponent(params.paymentId)}/refund`,
      {
        method: "POST",
        headers: {
          Authorization: authHeader(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: params.amountPaise,
          speed: "normal",
          notes: params.notes ?? {},
        }),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("[v0] Razorpay refund failed", response.status, detail.slice(0, 300));
      return {
        ok: false,
        error: "We could not process the refund automatically. Please contact support.",
      };
    }

    const refund = (await response.json()) as { status?: string };
    if (["processed", "pending", "created"].includes(refund.status ?? "")) {
      return { ok: true };
    }
    return { ok: false, error: "The refund was not accepted by Razorpay. Please contact support." };
  } catch (error) {
    console.error("[v0] Razorpay refund request error", error);
    return { ok: false, error: "Could not reach the payment provider to process the refund." };
  }
}

function safeCompare(a: string, b: string) {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
}

/** Checkout handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyCheckoutSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}) {
  if (!razorpayKeySecret || !params.signature) return false;
  const expected = crypto
    .createHmac("sha256", razorpayKeySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");
  return safeCompare(expected, params.signature);
}

/** Webhook signature: HMAC_SHA256(raw body, webhook secret). */
export function verifyWebhookSignature(rawBody: string, signature: string | null) {
  if (!razorpayWebhookSecret || !signature) return false;
  const expected = crypto
    .createHmac("sha256", razorpayWebhookSecret)
    .update(rawBody)
    .digest("hex");
  return safeCompare(expected, signature);
}
