import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { MediaPreview } from "@/components/media-preview";
import { CreatorShell } from "@/components/shells/creator-shell";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireCreator } from "@/lib/auth";
import { listOrders } from "@/lib/data/orders";
import { formatDate, formatINR } from "@/lib/format";
import type { OrderView } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Orders",
  robots: { index: false },
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "active", label: "In progress" },
  { key: "delivered", label: "Delivered" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

function matchesFilter(order: OrderView, filter: FilterKey) {
  switch (filter) {
    case "new":
      return order.status === "pending";
    case "active":
      return ["accepted", "in_progress", "revision_requested"].includes(order.status);
    case "delivered":
      return order.status === "delivered";
    case "completed":
      return order.status === "completed";
    case "cancelled":
      return order.status === "cancelled";
    default:
      return true;
  }
}

function actionLabel(order: OrderView) {
  if (order.status === "pending" && order.paymentStatus === "paid") return "Accept order";
  if (order.status === "accepted") return "Start working";
  if (order.status === "in_progress" || order.status === "revision_requested") {
    return "Deliver work";
  }
  return "Open order";
}

export default async function CreatorOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const activeFilter: FilterKey = FILTERS.some((filter) => filter.key === params.status)
    ? (params.status as FilterKey)
    : "all";

  const viewer = await requireCreator();
  const allOrders = await listOrders(viewer.supabase);
  const orders = allOrders
    .filter((order) => order.creatorId === viewer.creator.id)
    .filter((order) => matchesFilter(order, activeFilter));

  return (
    <CreatorShell
      title="Orders"
      description="Accept paid orders, start work, share deliveries and track what you earn."
    >
      <nav
        aria-label="Filter orders"
        className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
      >
        {FILTERS.map((filter) => {
          const active = filter.key === activeFilter;
          return (
            <Link
              key={filter.key}
              href={filter.key === "all" ? "/creator/orders" : `/creator/orders?status=${filter.key}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      {orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag aria-hidden />}
          title={activeFilter === "all" ? "No orders yet" : "No orders in this view"}
          description={
            activeFilter === "all"
              ? "Once a customer orders one of your published services, it will appear here with everything you need to deliver."
              : "Try another status filter to see your other orders."
          }
          action={
            <Button asChild>
              <Link href="/creator/services">View my services</Link>
            </Button>
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {orders.map((order) => {
            const awaitingPayment = order.paymentStatus !== "paid";
            const needsAction =
              !awaitingPayment &&
              ["pending", "accepted", "in_progress", "revision_requested"].includes(
                order.status,
              );
            return (
              <li key={order.id}>
                <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-card sm:flex-row sm:items-center sm:gap-5 sm:p-5">
                  <MediaPreview
                    src={order.serviceThumbnailUrl}
                    alt={order.serviceTitle}
                    className="aspect-[4/3] w-full shrink-0 rounded-xl border border-border sm:w-32"
                    sizes="(min-width: 640px) 128px, 100vw"
                  />

                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <p className="font-heading text-base font-bold leading-snug">
                      {order.serviceTitle}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{order.orderNumber}</span> · customer{" "}
                      {order.customerName} · {formatDate(order.createdAt)}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        You earn
                      </p>
                      <p className="font-heading text-lg font-extrabold">
                        {formatINR(order.creatorShareInr)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Order {formatINR(order.amountInr)}
                      </p>
                    </div>
                    <Button
                      asChild
                      size="sm"
                      variant={needsAction ? "default" : "outline"}
                      className="h-9 rounded-full"
                    >
                      <Link href={`/creator/orders/${order.id}`}>
                        {awaitingPayment && order.status === "pending"
                          ? "View order"
                          : actionLabel(order)}
                        <ArrowRight data-icon="inline-end" aria-hidden />
                      </Link>
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </CreatorShell>
  );
}
