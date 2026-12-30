import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CircleCheck,
  Clock,
  Package,
  Sparkles,
  Wallet,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { CustomerShell } from "@/components/shells/customer-shell";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { listServices } from "@/lib/data/catalog";
import {
  getNotifications,
  listOrders,
  summarizeCustomerOrders,
} from "@/lib/data/orders";
import { formatDate, formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "My dashboard",
  robots: { index: false },
};

export default async function CustomerDashboardPage() {
  const viewer = await requireUser("/dashboard");
  const [orders, notifications, recommended] = await Promise.all([
    listOrders(viewer.supabase),
    getNotifications(viewer.supabase, viewer.user.id, 4),
    listServices({ limit: 4, sort: "popular" }),
  ]);

  const myOrders = orders.filter((order) => order.customerId === viewer.user.id);
  const stats = summarizeCustomerOrders(myOrders);
  const needsAttention = myOrders.filter(
    (order) =>
      (order.status === "pending" && order.paymentStatus !== "paid") ||
      order.status === "delivered",
  );
  const recentOrders = myOrders.slice(0, 5);

  const statCards = [
    {
      label: "Active orders",
      value: stats.active,
      hint: "In progress with creators",
      icon: Clock,
    },
    {
      label: "Needs your action",
      value: stats.awaitingAction,
      hint: "Payments or deliveries to review",
      icon: Bell,
    },
    {
      label: "Completed",
      value: stats.completed,
      hint: "Delivered and approved",
      icon: CircleCheck,
    },
    {
      label: "Total spent",
      value: formatINR(stats.totalSpentInr),
      hint: "Paid orders, all time",
      icon: Wallet,
    },
  ];

  return (
    <CustomerShell
      title={`Welcome back, ${viewer.profile.fullName.split(" ")[0] || "there"}`}
      description="Track your orders, review deliveries and discover your next creator."
      actions={
        <Button asChild className="h-10 rounded-full px-4">
          <Link href="/services">
            Browse services
            <ArrowRight data-icon="inline-end" aria-hidden />
          </Link>
        </Button>
      }
    >
      <section
        aria-label="Order statistics"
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

      {needsAttention.length > 0 ? (
        <section
          aria-label="Orders that need your attention"
          className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-accent/40 p-5"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" aria-hidden />
            <h2 className="font-heading text-base font-bold">Orders that need you</h2>
          </div>
          <ul className="flex flex-col gap-3">
            {needsAttention.map((order) => (
              <li
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-card"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="truncate text-sm font-semibold">{order.serviceTitle}</p>
                  <p className="text-xs text-muted-foreground">
                    <span className="font-mono">{order.orderNumber}</span> ·{" "}
                    {order.creatorName} · {formatINR(order.amountInr)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={order.status} />
                  {order.paymentStatus !== "paid" ? (
                    <PaymentStatusBadge status={order.paymentStatus} />
                  ) : null}
                  <Button asChild size="sm" className="h-8 rounded-full">
                    <Link href={`/dashboard/orders/${order.id}`}>
                      {order.status === "delivered" ? "Review delivery" : "Complete payment"}
                    </Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex flex-col gap-4">
          <SectionHeading
            title="Recent orders"
            actionHref="/dashboard/orders"
            actionLabel="View all orders"
          />

          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<Package aria-hidden />}
              title="No orders yet"
              description="When you order a service it will appear here with its delivery timeline and files."
              action={
                <Button asChild>
                  <Link href="/services">Find a service</Link>
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col gap-3">
              {recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/dashboard/orders/${order.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-card outline-none transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <p className="truncate font-semibold">{order.serviceTitle}</p>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-mono">{order.orderNumber}</span> · by{" "}
                        {order.creatorName} · {formatDate(order.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-heading text-sm font-extrabold">
                          {formatINR(order.amountInr)}
                        </span>
                        <OrderStatusBadge status={order.status} />
                      </div>
                      <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
                    </div>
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
                Order updates will show up here.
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

          {!viewer.creator ? (
            <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-card">
              <h2 className="font-heading text-base font-bold">Have a creative skill?</h2>
              <p className="text-sm text-muted-foreground">
                Sell your editing or design services on Craftsy and keep 85% of every
                order.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-1 h-9 w-fit">
                <Link href="/become-a-creator">Become a creator</Link>
              </Button>
            </section>
          ) : (
            <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-card">
              <h2 className="font-heading text-base font-bold">Creator studio</h2>
              <p className="text-sm text-muted-foreground">
                Manage your services, orders and earnings.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-1 h-9 w-fit">
                <Link href="/creator/dashboard">Open creator studio</Link>
              </Button>
            </section>
          )}
        </aside>
      </div>

      {recommended.length > 0 ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            title="Recommended services"
            description="Popular packages customers are loving right now."
            actionHref="/services"
            actionLabel="Explore all"
          />
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {recommended.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        </section>
      ) : null}
    </CustomerShell>
  );
}
