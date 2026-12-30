"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  failure,
  success,
  successWith,
  validationFailure,
} from "@/lib/action-utils";
import { getViewer, type Viewer } from "@/lib/auth";
import { MAX_ORDER_FILES } from "@/lib/constants";
import { getOrder, getOrderConversationId } from "@/lib/data/orders";
import { isSupabaseConfigured } from "@/lib/env";
import { computeFees } from "@/lib/format";
import { canTransition, type OrderActor } from "@/lib/orders";
import { refundRazorpayPayment } from "@/lib/razorpay";
import { BUCKET_RULES, isOwnedStoragePath } from "@/lib/storage/config";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult, FileKind, OrderView } from "@/lib/types";
import {
  deliverOrderSchema,
  orderCancelSchema,
  orderCheckoutSchema,
  orderMessageSchema,
  reviewSchema,
  revisionRequestSchema,
  type DeliverOrderInput,
  type OrderCheckoutInput,
  type OrderMessageInput,
  type ReviewInput,
  type RevisionRequestInput,
} from "@/lib/validation";

const idSchema = z.string().trim().min(1, "Missing id").max(64);

const uploadedFileSchema = z.object({
  path: z.string().trim().min(1).max(500),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().min(1).max(120),
  sizeBytes: z.number().int().positive().max(BUCKET_RULES["order-files"].maxBytes),
});

const attachFilesSchema = z.object({
  orderId: idSchema,
  kind: z.enum(["requirement", "deliverable", "revision_deliverable"]),
  message: z.string().trim().max(1000).optional().default(""),
  files: z.array(uploadedFileSchema).min(1, "Add at least one file").max(MAX_ORDER_FILES),
});

export type UploadedFileMeta = z.infer<typeof uploadedFileSchema>;
export type AttachOrderFilesInput = z.infer<typeof attachFilesSchema>;

function revalidateOrder(orderId: string) {
  revalidatePath(`/dashboard/orders/${orderId}`);
  revalidatePath(`/creator/orders/${orderId}`);
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/orders");
  revalidatePath("/creator/dashboard");
  revalidatePath("/creator/orders");
}

function actorFor(order: OrderView, viewer: Viewer): OrderActor | null {
  if (order.customerId === viewer.user.id) return "customer";
  if (order.creatorUserId === viewer.user.id) return "creator";
  return null;
}

async function postSystemlessMessage(
  viewer: Viewer,
  orderId: string,
  body: string,
): Promise<void> {
  const trimmed = body.trim();
  if (!trimmed) return;
  let conversationId = await getOrderConversationId(viewer.supabase, orderId);
  if (!conversationId) {
    const { data } = await viewer.supabase
      .from("conversations")
      .insert({ order_id: orderId })
      .select("id")
      .single();
    conversationId = (data?.id as string | undefined) ?? null;
  }
  if (!conversationId) return;
  await viewer.supabase
    .from("messages")
    .insert({ conversation_id: conversationId, sender_id: viewer.user.id, body: trimmed });
}

export async function createOrder(
  input: OrderCheckoutInput,
): Promise<ActionResult<{ orderId: string }>> {
  const parsed = orderCheckoutSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  if (!isSupabaseConfigured()) {
    return failure("Orders are not available yet. Connect Supabase to enable checkout.");
  }

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to place an order.");
  if (viewer.profile.isSuspended) {
    return failure("Your account is suspended. Contact support to continue.");
  }

  const { supabase, user } = viewer;

  const { data: packageRow, error: packageError } = await supabase
    .from("service_packages")
    .select(
      "id, tier, name, price_inr, delivery_days, revisions, service_id, services!inner(id, title, status, creator_id)",
    )
    .eq("id", parsed.data.packageId)
    .maybeSingle();

  if (packageError || !packageRow) {
    return failure("That package is no longer available. Refresh the service page and try again.");
  }

  const packageData = packageRow as {
    id: string;
    tier: "basic" | "standard" | "premium";
    name: string;
    price_inr: number;
    delivery_days: number;
    revisions: number;
    service_id: string;
    services: { id: string; title: string; status: string; creator_id: string } | { id: string; title: string; status: string; creator_id: string }[];
  };
  const service = Array.isArray(packageData.services)
    ? packageData.services[0]
    : packageData.services;

  if (
    !service ||
    service.id !== parsed.data.serviceId ||
    packageData.service_id !== service.id ||
    service.status !== "published"
  ) {
    return failure("This service is not available for orders right now.");
  }

  const { data: creatorRow } = await supabase
    .from("creator_profiles")
    .select("user_id, status")
    .eq("id", service.creator_id)
    .maybeSingle();

  if (!creatorRow || creatorRow.status !== "approved") {
    return failure("This creator is not accepting orders right now.");
  }
  if (creatorRow.user_id === user.id) {
    return failure("You cannot order your own service.");
  }

  // Amount is always derived from the database package price — never the client.
  const amountInr = packageData.price_inr;
  const { platformFeeInr, creatorShareInr } = computeFees(amountInr);

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      customer_id: user.id,
      creator_id: service.creator_id,
      service_id: service.id,
      package_id: packageData.id,
      package_tier: packageData.tier,
      package_name: packageData.name,
      requirements: parsed.data.requirements,
      amount_inr: amountInr,
      platform_fee_inr: platformFeeInr,
      creator_share_inr: creatorShareInr,
      delivery_days: packageData.delivery_days,
      revisions_limit: packageData.revisions,
      status: "pending",
      payment_status: "unpaid",
    })
    .select("id")
    .single();

  if (error || !order) {
    console.error("[v0] createOrder insert failed", error?.code, error?.message);
    return failure("We could not place your order. Please try again.");
  }

  revalidateOrder(order.id as string);
  return successWith({ orderId: order.id as string });
}

export async function attachOrderFiles(input: AttachOrderFilesInput): Promise<ActionResult> {
  const parsed = attachFilesSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const order = await getOrder(viewer.supabase, parsed.data.orderId);
  if (!order) return failure("Order not found.");
  const actor = actorFor(order, viewer);
  if (!actor) return failure("Order not found.");

  const { kind } = parsed.data;
  const allowed =
    (actor === "customer" && kind === "requirement" && order.status === "pending") ||
    (actor === "creator" &&
      kind === "deliverable" &&
      ["accepted", "in_progress", "revision_requested"].includes(order.status)) ||
    (actor === "creator" &&
      kind === "revision_deliverable" &&
      ["in_progress", "revision_requested"].includes(order.status));

  if (!allowed) {
    return failure("You can't add files to this order at its current stage.");
  }

  const allowedMime = BUCKET_RULES["order-files"].mimeTypes;
  for (const file of parsed.data.files) {
    if (!isOwnedStoragePath(viewer.user.id, file.path)) {
      return failure("That file path does not belong to your account.");
    }
    if (!allowedMime.includes(file.mimeType)) {
      return failure(`Unsupported file type: ${file.mimeType}.`);
    }
  }

  const { count } = await viewer.supabase
    .from("order_files")
    .select("id", { count: "exact", head: true })
    .eq("order_id", order.id);

  if ((count ?? 0) + parsed.data.files.length > 25) {
    return failure("This order has reached the file limit. Remove a file or start a new order.");
  }

  const rows = parsed.data.files.map((file) => ({
    order_id: order.id,
    uploader_id: viewer.user.id,
    kind: kind as FileKind,
    file_name: file.fileName.slice(0, 200),
    storage_path: file.path,
    mime_type: file.mimeType,
    size_bytes: file.sizeBytes,
    message: parsed.data.message ? parsed.data.message.slice(0, 1000) : null,
  }));

  const { error } = await viewer.supabase.from("order_files").insert(rows);
  if (error) {
    console.error("[v0] attachOrderFiles insert failed", error.code, error.message);
    return failure("We could not save those files. Please try uploading again.");
  }

  await postSystemlessMessage(viewer, order.id, parsed.data.message ?? "");
  revalidateOrder(order.id);
  return success();
}

export async function acceptOrder(orderId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(orderId);
  if (!id.success) return failure("Invalid order.");
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const order = await getOrder(viewer.supabase, id.data);
  if (!order || order.creatorUserId !== viewer.user.id) return failure("Order not found.");
  if (order.paymentStatus !== "paid") {
    return failure("The customer's payment is still pending, so this order can't be accepted yet.");
  }
  if (!canTransition(order.status, "accepted", "creator")) {
    return failure("This order can no longer be accepted.");
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await viewer.supabase
    .from("orders")
    .update({ status: "accepted", accepted_at: now, updated_at: now })
    .eq("id", order.id)
    .eq("status", order.status)
    .select("id");

  if (error || !updated?.length) {
    console.error("[v0] acceptOrder failed", error?.code, error?.message);
    return failure("This order changed a moment ago. Refresh and try again.");
  }

  revalidateOrder(order.id);
  return success();
}

export async function startOrder(orderId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(orderId);
  if (!id.success) return failure("Invalid order.");
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");

  const order = await getOrder(viewer.supabase, id.data);
  if (!order || order.creatorUserId !== viewer.user.id) return failure("Order not found.");
  if (!canTransition(order.status, "in_progress", "creator")) {
    return failure("This order can't be started from its current status.");
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await viewer.supabase
    .from("orders")
    .update({ status: "in_progress", updated_at: now })
    .eq("id", order.id)
    .eq("status", order.status)
    .select("id");

  if (error || !updated?.length) {
    return failure("This order changed a moment ago. Refresh and try again.");
  }

  revalidateOrder(order.id);
  return success();
}

export async function deliverOrder(input: DeliverOrderInput): Promise<ActionResult> {
  const parsed = deliverOrderSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const order = await getOrder(viewer.supabase, parsed.data.orderId);
  if (!order || order.creatorUserId !== viewer.user.id) return failure("Order not found.");
  if (order.paymentStatus !== "paid") {
    return failure("This order has not been paid yet.");
  }
  if (!canTransition(order.status, "delivered", "creator")) {
    return failure("Deliverables can only be sent while work is in progress or after a revision request.");
  }

  const { data: deliverable } = await viewer.supabase
    .from("order_files")
    .select("id")
    .eq("order_id", order.id)
    .in("kind", ["deliverable", "revision_deliverable"])
    .limit(1);

  if (!deliverable || deliverable.length === 0) {
    return failure("Upload at least one deliverable file before marking this order delivered.");
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await viewer.supabase
    .from("orders")
    .update({ status: "delivered", delivered_at: now, updated_at: now })
    .eq("id", order.id)
    .eq("status", order.status)
    .select("id");

  if (error || !updated?.length) {
    console.error("[v0] deliverOrder failed", error?.code, error?.message);
    return failure("This order changed a moment ago. Refresh and try again.");
  }

  await postSystemlessMessage(viewer, order.id, parsed.data.message);
  revalidateOrder(order.id);
  return success();
}

export async function requestRevision(input: RevisionRequestInput): Promise<ActionResult> {
  const parsed = revisionRequestSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");

  const order = await getOrder(viewer.supabase, parsed.data.orderId);
  if (!order || order.customerId !== viewer.user.id) return failure("Order not found.");
  if (!canTransition(order.status, "revision_requested", "customer")) {
    return failure("You can request a revision only after the creator delivers the order.");
  }
  if (order.revisionsUsed >= order.revisionsLimit) {
    return failure(
      "All revisions in this package have been used. You can approve the delivery or message the creator to agree on extras.",
    );
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await viewer.supabase
    .from("orders")
    .update({
      status: "revision_requested",
      revisions_used: order.revisionsUsed + 1,
      updated_at: now,
    })
    .eq("id", order.id)
    .eq("status", "delivered")
    .eq("revisions_used", order.revisionsUsed)
    .select("id");

  if (error || !updated?.length) {
    return failure("This order changed a moment ago. Refresh and try again.");
  }

  await postSystemlessMessage(viewer, order.id, parsed.data.message);
  revalidateOrder(order.id);
  return success();
}

export async function completeOrder(orderId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(orderId);
  if (!id.success) return failure("Invalid order.");
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");

  const order = await getOrder(viewer.supabase, id.data);
  if (!order || order.customerId !== viewer.user.id) return failure("Order not found.");
  if (!canTransition(order.status, "completed", "customer")) {
    return failure("You can approve an order once the creator has delivered it.");
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await viewer.supabase
    .from("orders")
    .update({ status: "completed", completed_at: now, updated_at: now })
    .eq("id", order.id)
    .eq("status", "delivered")
    .select("id");

  if (error || !updated?.length) {
    console.error("[v0] completeOrder failed", error?.code, error?.message);
    return failure("This order changed a moment ago. Refresh and try again.");
  }

  revalidateOrder(order.id);
  return success();
}

export async function cancelOrder(input: {
  orderId: string;
  reason?: string;
}): Promise<ActionResult> {
  const parsed = orderCancelSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");

  const order = await getOrder(viewer.supabase, parsed.data.orderId);
  if (!order) return failure("Order not found.");
  const actor = actorFor(order, viewer);
  if (!actor) return failure("Order not found.");

  if (!canTransition(order.status, "cancelled", actor)) {
    return failure(
      actor === "customer"
        ? "You can only cancel an order while it is waiting for the creator to accept it."
        : "This order can no longer be cancelled.",
    );
  }

  let refunded = false;
  if (order.paymentStatus === "paid") {
    const { data: paymentRow } = await viewer.supabase
      .from("orders")
      .select("razorpay_payment_id")
      .eq("id", order.id)
      .maybeSingle();
    const paymentId = paymentRow?.razorpay_payment_id as string | null;
    if (!paymentId) {
      return failure(
        "This order is paid but has no payment reference for an automatic refund. Please contact support.",
      );
    }
    const refund = await refundRazorpayPayment({
      paymentId,
      amountPaise: order.amountInr * 100,
      notes: { order_id: order.id, order_number: order.orderNumber },
    });
    if (!refund.ok) return failure(refund.error);
    refunded = true;
  }

  const now = new Date().toISOString();
  const update: Record<string, unknown> = {
    status: "cancelled",
    cancelled_at: now,
    updated_at: now,
  };
  if (refunded) update.payment_status = "refunded";

  // payment_status is not writable by the authenticated role, so a refunded
  // cancellation is applied with the service-role client after re-verifying
  // the order state above.
  const writer = refunded ? createAdminClient() : viewer.supabase;
  if (!writer) {
    return failure(
      "The refund was initiated but the order could not be updated. Please contact support with your order number.",
    );
  }

  const { data: updated, error } = await writer
    .from("orders")
    .update(update)
    .eq("id", order.id)
    .eq("status", order.status)
    .select("id");

  if (error || !updated?.length) {
    console.error("[v0] cancelOrder failed", error?.code, error?.message);
    return failure(
      refunded
        ? "Your refund was initiated but the order could not be updated. Please contact support with your order number."
        : "This order changed a moment ago. Refresh and try again.",
    );
  }

  if (parsed.data.reason) {
    await postSystemlessMessage(viewer, order.id, `Cancelled: ${parsed.data.reason}`);
  }

  revalidateOrder(order.id);
  return success();
}

export async function sendOrderMessage(input: OrderMessageInput): Promise<ActionResult> {
  const parsed = orderMessageSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const order = await getOrder(viewer.supabase, parsed.data.orderId);
  if (!order || !actorFor(order, viewer)) return failure("Order not found.");

  await postSystemlessMessage(viewer, order.id, parsed.data.body);
  revalidateOrder(order.id);
  return success();
}

export async function submitReview(input: ReviewInput): Promise<ActionResult> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const order = await getOrder(viewer.supabase, parsed.data.orderId);
  if (!order || order.customerId !== viewer.user.id) return failure("Order not found.");
  if (order.status !== "completed") {
    return failure("You can leave a review once the order is completed.");
  }
  if (order.hasReview) return failure("You have already reviewed this order.");

  const { error } = await viewer.supabase.from("reviews").insert({
    order_id: order.id,
    service_id: order.serviceId,
    creator_id: order.creatorId,
    customer_id: viewer.user.id,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
  });

  if (error) {
    if (error.code === "23505") return failure("You have already reviewed this order.");
    console.error("[v0] submitReview failed", error.code, error.message);
    return failure("We could not save your review. Please try again.");
  }

  revalidateOrder(order.id);
  revalidatePath(`/services/${order.serviceId}`);
  revalidatePath(`/creators/${order.creatorId}`);
  return success();
}
