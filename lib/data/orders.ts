import type { SupabaseClient } from "@supabase/supabase-js";
import { SIGNED_URL_TTL_SECONDS } from "@/lib/constants";
import type {
  FileKind,
  NotificationView,
  OrderFileView,
  OrderMessageView,
  OrderStatus,
  OrderView,
  PackageTier,
  PaymentStatus,
} from "@/lib/types";

type OrderRpcRow = {
  id: string;
  order_number: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  amount_inr: number;
  platform_fee_inr: number;
  creator_share_inr: number;
  package_tier: PackageTier;
  package_name: string;
  requirements: string;
  delivery_days: number;
  revisions_limit: number;
  revisions_used: number;
  created_at: string;
  accepted_at: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  paid_at: string | null;
  service_id: string;
  service_title: string | null;
  service_thumbnail_url: string | null;
  customer_id: string;
  customer_name: string | null;
  customer_avatar_url: string | null;
  creator_id: string;
  creator_user_id: string;
  creator_name: string | null;
  creator_avatar_url: string | null;
  review_id: string | null;
  review_rating: number | null;
  review_comment: string | null;
  conversation_id: string | null;
};

type OrderFileRow = {
  id: string;
  order_id: string;
  kind: FileKind;
  file_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  message: string | null;
  created_at: string;
  uploader_name: string | null;
};

type MessageRow = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  sender_name: string | null;
  sender_avatar_url: string | null;
};

function mapOrderRow(row: OrderRpcRow): OrderView {
  return {
    id: row.id,
    orderNumber: row.order_number,
    status: row.status,
    paymentStatus: row.payment_status,
    amountInr: row.amount_inr,
    platformFeeInr: row.platform_fee_inr,
    creatorShareInr: row.creator_share_inr,
    packageTier: row.package_tier,
    packageName: row.package_name,
    requirements: row.requirements,
    deliveryDays: row.delivery_days,
    revisionsLimit: row.revisions_limit,
    revisionsUsed: row.revisions_used,
    createdAt: row.created_at,
    acceptedAt: row.accepted_at,
    deliveredAt: row.delivered_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    paidAt: row.paid_at,
    serviceId: row.service_id,
    serviceTitle: row.service_title ?? "Service",
    serviceThumbnailUrl: row.service_thumbnail_url,
    customerId: row.customer_id,
    customerName: row.customer_name ?? "Craftsy customer",
    customerAvatarUrl: row.customer_avatar_url,
    creatorId: row.creator_id,
    creatorUserId: row.creator_user_id,
    creatorName: row.creator_name ?? "Craftsy creator",
    creatorAvatarUrl: row.creator_avatar_url,
    hasReview: Boolean(row.review_id),
    review: row.review_id
      ? {
          id: row.review_id,
          rating: row.review_rating ?? 0,
          comment: row.review_comment ?? "",
        }
      : null,
  };
}

/** Orders the viewer is allowed to see (customer, creator, or admin). */
export async function listOrders(supabase: SupabaseClient): Promise<OrderView[]> {
  const { data, error } = await supabase.rpc("list_orders");
  if (error || !data) return [];
  return (data as OrderRpcRow[]).map(mapOrderRow);
}

export async function getOrder(
  supabase: SupabaseClient,
  orderId: string,
): Promise<OrderView | null> {
  const { data, error } = await supabase.rpc("list_orders", { p_order_id: orderId });
  if (error || !data) return null;
  const rows = data as OrderRpcRow[];
  return rows.length > 0 ? mapOrderRow(rows[0]) : null;
}

export async function getOrderFiles(
  supabase: SupabaseClient,
  orderId: string,
): Promise<OrderFileView[]> {
  const { data, error } = await supabase
    .from("order_files_view")
    .select("*")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  const rows = data as OrderFileRow[];

  const paths = Array.from(new Set(rows.map((row) => row.storage_path)));
  const urlByPath = new Map<string, string>();
  if (paths.length > 0) {
    const { data: signed } = await supabase.storage
      .from("order-files")
      .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS);
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) urlByPath.set(item.path, item.signedUrl);
    }
  }

  return rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    fileName: row.file_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    message: row.message,
    createdAt: row.created_at,
    uploaderName: row.uploader_name ?? "Craftsy user",
    url: urlByPath.get(row.storage_path) ?? null,
  }));
}

export async function getOrderConversationId(
  supabase: SupabaseClient,
  orderId: string,
): Promise<string | null> {
  const { data } = await supabase
    .from("conversations")
    .select("id")
    .eq("order_id", orderId)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

export async function getOrderMessages(
  supabase: SupabaseClient,
  orderId: string,
): Promise<OrderMessageView[]> {
  const conversationId = await getOrderConversationId(supabase, orderId);
  if (!conversationId) return [];

  const { data, error } = await supabase
    .from("order_messages_view")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error || !data) return [];
  return (data as MessageRow[]).map((row) => ({
    id: row.id,
    body: row.body,
    createdAt: row.created_at,
    senderId: row.sender_id,
    senderName: row.sender_name ?? "Craftsy user",
    senderAvatarUrl: row.sender_avatar_url,
  }));
}

export async function getNotifications(
  supabase: SupabaseClient,
  userId: string,
  limit = 6,
): Promise<NotificationView[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("id, title, body, link, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id as string,
    title: row.title as string,
    body: row.body as string,
    link: (row.link as string | null) ?? null,
    readAt: (row.read_at as string | null) ?? null,
    createdAt: row.created_at as string,
  }));
}

/* ------------------------------------------------------------------ */
/* Aggregations used by dashboards                                     */
/* ------------------------------------------------------------------ */

export type OrderStats = {
  total: number;
  active: number;
  awaitingAction: number;
  completed: number;
  cancelled: number;
  totalSpentInr: number;
  totalEarnedInr: number;
  pendingClearanceInr: number;
};

export function summarizeCustomerOrders(orders: OrderView[]): OrderStats {
  const paid = orders.filter((o) => o.paymentStatus === "paid");
  return {
    total: orders.length,
    active: orders.filter((o) =>
      ["accepted", "in_progress", "revision_requested", "delivered"].includes(o.status),
    ).length,
    awaitingAction: orders.filter((o) =>
      o.status === "pending" ? o.paymentStatus === "unpaid" : o.status === "delivered",
    ).length,
    completed: orders.filter((o) => o.status === "completed").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
    totalSpentInr: paid
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + o.amountInr, 0),
    totalEarnedInr: 0,
    pendingClearanceInr: 0,
  };
}

export function summarizeCreatorOrders(orders: OrderView[]): OrderStats {
  const paidActive = orders.filter(
    (o) =>
      o.paymentStatus === "paid" &&
      o.status !== "completed" &&
      o.status !== "cancelled",
  );
  return {
    total: orders.length,
    active: paidActive.length,
    awaitingAction: orders.filter((o) =>
      ["pending", "accepted", "in_progress", "revision_requested"].includes(o.status) &&
      !(o.status === "pending" && o.paymentStatus !== "paid"),
    ).length,
    completed: orders.filter((o) => o.status === "completed").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
    totalSpentInr: 0,
    totalEarnedInr: orders
      .filter((o) => o.status === "completed")
      .reduce((sum, o) => sum + o.creatorShareInr, 0),
    pendingClearanceInr: paidActive.reduce((sum, o) => sum + o.creatorShareInr, 0),
  };
}
