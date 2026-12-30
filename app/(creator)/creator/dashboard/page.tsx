import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CircleCheck,
  Clock,
  Plus,
  Wallet,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { SectionHeading } from "@/components/section-heading";
import { CreatorShell } from "@/components/shells/creator-shell";
import {
  CreatorStatusBadge,
  OrderStatusBadge,
  ServiceStatusBadge,
} from "@/components/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireCreator } from "@/lib/auth";
import { CREATOR_STATUS_META } from "@/lib/constants";
import { listCreatorServicesForManage } from "@/lib/data/creator";
import {
  getNotifications,
  listOrders,
  summarizeCreatorOrders,
} from "@/lib/data/orders";
import { formatDate, formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Creator studio",
  robots: { index: false },
};

export default async function CreatorDashboardPage() {
  const viewer = await requireCreator();
  const creator = viewer.creator;

  const [allOrders, services, notifications] = await Promise.all([
    listOrders(viewer.supabase),
    listCreatorServicesForManage(viewer.supabase, creator.id),
    getNotifications(viewer.supabase, viewer.user.id, 4),
  ]);

  const orders = allOrders.filter((order) => order.creatorId === creator.id);
  const stats = summarizeCreatorOrders(orders);
  const publishedCount = services.filter((service) => service.status === "published").length;
  const needsAction = orders.filter(
    (order) =>
      order.paymentStatus === "paid" &&
      ["pending", "accepted", "in_progress", "revision_requested"].includes(order.status),
  );

  const actionCopy: Record<string, string> = {
    pending: "Accept order",
    accepted: "Start working",
    in_progress: "Deliver work",
    revision_requested: "Send revision",
  };

  const statCards = [
    {
      label: "Total earned",
      value: formatINR(stats.totalEarnedInr),
      hint: "Your 85% share of completed orders",
      icon: Wallet,
    },
    {
      label: "Pending clearance",
      value: formatINR(stats.pendingClearanceInr),
      hint: "Paid orders still in progress",
      icon: Clock,
    },
    {
      label: "Active orders",
      value: stats.active,
      hint: "Paid and not yet completed",
      icon: CircleCheck,
    },
    {
      label: "Published services",
      value: publishedCount,
      hint: `${services.length} total in your studio`,
      icon: Plus,
    },
  ];

  return (
    <CreatorShell
      title={`Hi ${viewer.profile.fullName.split(" ")[0] || "creator"}`}
      description="Here's what's happening across your services and orders today."
      actions={
        <Button asChild className="h-10 rounded-full px-4">
          <Link href="/creator/services/new">
            <Plus data-icon="inline-start" aria-hidden />
            New service
          </Link>
        </Button>
      }
    >
      {creator.status !== "approved" ? (
        <Alert
          className={cn(
            creator.status === "rejected"
              ? "border-destructive/30 bg-destructive/5"
              : "border-warning/30 bg-warning/5",
          )}
        >
          <CreatorStatusBadge status={creator.status} />
          <AlertTitle className="mt-1">
            {creator.status === "pending"
              ? "Your creator profile is under review"
              : "Your creator profile needs changes"}
          </AlertTitle>
          <AlertDescription>
            {CREATOR_STATUS_META[creator.status].description}{" "}
            <Link href="/creator/profile" className="font-semibold underline">
              Review your profile
            </Link>
          </AlertDescription>
        </Alert>
      ) : null}

      <section
        aria-label="Creator statistics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {statCards.map((card) => (
          <div
            key={card.label}
            className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-card"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
              <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <card.icon className="size-4" aria-hidden />
              </span>
            </div>
            <p className="font-heading text-2xl font-extrabold">{card.value}</p>
            <p className="text-xs text-muted-foreground">{card.hint}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          title="Orders needing you"
          actionHref="/creator/orders"
          actionLabel="All orders"
        />

        {needsAction.length === 0 ? (
          <EmptyState
            icon={<Bell aria-hidden />}
            title="Nothing needs your attention"
            description="New paid orders, accepted orders waiting to start and deliveries in progress will appear here."
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {needsAction.map((order) => (
              <li key={order.id}>
                <article className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-card">
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="truncate text-sm font-semibold">{order.serviceTitle}</p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{order.orderNumber}</span> ·{" "}
                      {order.customerName} · {formatDate(order.createdAt)}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <OrderStatusBadge status={order.status} />
                      <span className="text-sm font-semibold">
                        You earn {formatINR(order.creatorShareInr)}
                      </span>
                    </div>
                  </div>
                  <Button asChild size="sm" className="h-9 rounded-full">
                    <Link href={`/creator/orders/${order.id}`}>
                      {actionCopy[order.status] ?? "Open order"}
                      <ArrowRight data-icon="inline-end" aria-hidden />
                    </Link>
                  </Button>
                </article>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex flex-col gap-4">
          <SectionHeading
            title="Your services"
            actionHref="/creator/services"
            actionLabel="Manage services"
          />

          {services.length === 0 ? (
            <EmptyState
              icon={<Plus aria-hidden />}
              title="Create your first service"
              description="Turn your skills into three clear packages — Basic, Standard and Premium — and publish when you're approved."
              action={
                <Button asChild>
                  <Link href="/creator/services/new">New service</Link>
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {services.slice(0, 4).map((service) => (
                <li key={service.id}>
                  <Link
                    href={`/creator/services/${service.id}/edit`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-card outline-none transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="truncate font-semibold">{service.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {service.categoryName} · from {formatINR(service.startingPrice)} ·{" "}
                        {service.ordersCount === 1
                          ? "1 order"
                          : `${service.ordersCount} orders`}
                      </p>
                    </div>
                    <ServiceStatusBadge status={service.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-heading text-base font-bold">Notifications</h2>
            {notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                New orders and status updates will show up here.
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {notifications.map((notification) => (
                  <li key={notification.id} className="flex gap-2 text-sm">
                    <span
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        notification.readAt ? "bg-border" : "bg-primary",
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0">
                      {notification.link ? (
                        <Link
                          href={notification.link}
                          className="font-semibold hover:underline"
                        >
                          {notification.title}
                        </Link>
                      ) : (
                        <p className="font-semibold">{notification.title}</p>
                      )}
                      <p className="text-xs text-muted-foreground">{notification.body}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(notification.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-heading text-base font-bold">Quick links</h2>
            <div className="flex flex-col gap-2">
              <Button asChild variant="outline" size="sm" className="h-9 justify-start">
                <Link href="/creator/earnings">View earnings breakdown</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-9 justify-start">
                <Link href="/creator/portfolio">Manage portfolio</Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-9 justify-start">
                <Link href="/creator/profile">Edit creator profile</Link>
              </Button>
            </div>
          </section>
        </aside>
      </div>
    </CreatorShell>
  );
}
