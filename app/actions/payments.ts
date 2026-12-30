"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { failure, success, successWith, validationFailure } from "@/lib/action-utils";
import { getViewer } from "@/lib/auth";
import { getOrder } from "@/lib/data/orders";
import {
  isRazorpayConfigured,
  razorpayKeyId,
  SETUP_ENV_NAMES,
} from "@/lib/env";
import {
  createRazorpayOrder,
  fetchRazorpayPayment,
  verifyCheckoutSignature,
} from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/lib/types";

export type PaymentSession = {
  razorpayOrderId: string;
  amountPaise: number;
  currency: "INR";
  keyId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  description: string;
};

const confirmSchema = z.object({
  orderId: z.string().trim().min(1).max(64),
  razorpayOrderId: z.string().trim().min(1).max(120),
  razorpayPaymentId: z.string().trim().min(1).max(120),
  razorpaySignature: z.string().trim().min(1).max(256),
});

function revalidateOrder(orderId: string) {
  revalidatePath(`/dashboard/orders/${orderId}`);
  revalidatePath("/dashboard/orders");
  revalidatePath("/dashboard");
}

export async function createPaymentSession(
  orderId: string,
): Promise<ActionResult<PaymentSession>> {
  if (!isRazorpayConfigured()) {
    return failure(
      "Online payments are not configured yet. Add NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable checkout.",
    );
  }
  const admin = createAdminClient();
  if (!admin) {
    return failure(
      `Payments need the server key. Add ${SETUP_ENV_NAMES} to this project.`,
    );
  }

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to pay for this order.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const order = await getOrder(viewer.supabase, orderId);
  if (!order || order.customerId !== viewer.user.id) return failure("Order not found.");
  if (order.paymentStatus === "paid") return failure("This order is already paid.");
  if (order.status !== "pending") {
    return failure("This order can no longer be paid online. Please contact support.");
  }

  const { data: orderRow, error: orderError } = await admin
    .from("orders")
    .select("id, order_number, amount_inr, razorpay_order_id, payment_status, status")
    .eq("id", order.id)
    .maybeSingle();

  if (orderError || !orderRow) return failure("Order not found.");
  if (orderRow.payment_status === "paid") return failure("This order is already paid.");

  const amountPaise = orderRow.amount_inr * 100;
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return failure("This order has an invalid amount. Please contact support.");
  }

  let razorpayOrderId = (orderRow.razorpay_order_id as string | null) ?? null;

  if (!razorpayOrderId) {
    const created = await createRazorpayOrder({
      amountPaise,
      receipt: orderRow.order_number as string,
      notes: {
        order_id: order.id,
        order_number: orderRow.order_number as string,
        customer_id: viewer.user.id,
      },
    });
    if (!created.ok) return failure(created.error);
    razorpayOrderId = created.order.id;

    const { error: updateError } = await admin
      .from("orders")
      .update({
        razorpay_order_id: razorpayOrderId,
        payment_status: "created",
        updated_at: new Date().toISOString(),
      })
      .eq("id", order.id)
      .eq("payment_status", orderRow.payment_status as string);

    if (updateError) {
      console.error("[v0] failed to store razorpay order id", updateError.code);
      return failure("Could not start the payment. Please try again.");
    }
  }

  return successWith({
    razorpayOrderId,
    amountPaise,
    currency: "INR",
    keyId: razorpayKeyId,
    orderNumber: order.orderNumber,
    customerName: viewer.profile.fullName,
    customerEmail: viewer.profile.email,
    description: `${order.serviceTitle} — ${order.packageName}`,
  } satisfies PaymentSession);
}

export async function confirmPayment(input: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): Promise<ActionResult> {
  const parsed = confirmSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const admin = createAdminClient();
  if (!admin) return failure("Payments are not configured on the server.");

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to confirm this payment.");

  const order = await getOrder(viewer.supabase, parsed.data.orderId);
  if (!order || order.customerId !== viewer.user.id) return failure("Order not found.");
  if (order.paymentStatus === "paid") return success();

  const { data: orderRow } = await admin
    .from("orders")
    .select("id, order_number, amount_inr, razorpay_order_id, payment_status, status")
    .eq("id", order.id)
    .maybeSingle();

  if (!orderRow) return failure("Order not found.");
  if (orderRow.payment_status === "paid") return success();

  if (
    !orderRow.razorpay_order_id ||
    orderRow.razorpay_order_id !== parsed.data.razorpayOrderId
  ) {
    return failure("We could not match that payment to this order.");
  }

  const signatureValid = verifyCheckoutSignature({
    razorpayOrderId: parsed.data.razorpayOrderId,
    razorpayPaymentId: parsed.data.razorpayPaymentId,
    signature: parsed.data.razorpaySignature,
  });

  if (!signatureValid) {
    console.error("[v0] razorpay signature mismatch for order", order.id);
    return failure(
      "We could not verify that payment. If money left your account, Razorpay will reverse it automatically within 5–7 days.",
    );
  }

  // Re-verify amount, currency and status against Razorpay — never trust the client.
  const payment = await fetchRazorpayPayment(parsed.data.razorpayPaymentId);
  if (!payment) {
    return failure(
      "We could not reach Razorpay to confirm this payment. Wait a moment and refresh the order.",
    );
  }

  const expectedPaise = orderRow.amount_inr * 100;
  const paymentValid =
    payment.order_id === parsed.data.razorpayOrderId &&
    payment.amount === expectedPaise &&
    payment.currency === "INR" &&
    ["captured", "authorized"].includes(payment.status);

  if (!paymentValid) {
    console.error(
      "[v0] razorpay payment mismatch",
      payment.id,
      payment.status,
      payment.amount,
      expectedPaise,
    );
    return failure(
      "That payment does not match this order. If money left your account, contact support with your payment id.",
    );
  }

  const { error } = await admin
    .from("orders")
    .update({
      payment_status: "paid",
      razorpay_payment_id: payment.id,
      paid_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id)
    .neq("payment_status", "paid");

  if (error) {
    console.error("[v0] failed to mark order paid", error.code, error.message);
    return failure(
      "Your payment succeeded but we could not update the order yet. Refresh in a minute — the webhook will confirm it.",
    );
  }

  revalidateOrder(order.id);
  return success();
}
