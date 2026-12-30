import type { Metadata } from "next";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { BadgeCheck } from "lucide-react";
import { CreatorReviewButtons } from "@/components/admin/admin-action-buttons";
import { EmptyState } from "@/components/empty-state";
import { AdminSetupNotice, AdminShell } from "@/components/shells/admin-shell";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAdmin } from "@/lib/auth";
import { getAdminOverview } from "@/lib/data/admin";
import { formatDate, formatINR } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Admin overview",
  robots: { index: false },
};

async function AdminOverviewContent({ admin }: { admin: SupabaseClient }) {
  const overview = await getAdminOverview(admin);

  const statCards = [
    {
      label: "Total users",
      value: overview.counts.users,
      hint: `${overview.counts.creators} creator profiles`,
    },
    {
      label: "Pending creator approvals",
      value: overview.counts.pendingCreators,
      hint: "Waiting for review",
    },
    {
      label: "Services",
      value: overview.counts.services,
      hint: `${overview.counts.publishedServices} published`,
    },
    {
      label: "Orders",
      value: overview.counts.orders,
      hint: `${overview.counts.paidOrders} paid`,
    },
    {
      label: "Gross order value",
      value: formatINR(overview.revenue.gmvInr),
      hint: "Paid, non-cancelled orders",
    },
    {
      label: "Platform commission",
      value: formatINR(overview.revenue.commissionInr),
      hint: "15% of settled orders",
    },
  ];

  return (
    <>
      <section
        aria-label="Platform statistics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {statCards.map((card) => (
          <div
            key={card.label}
            className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-card"
          >
            <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
            <p className="font-heading text-2xl font-extrabold">{card.value}</p>
            <p className="text-xs text-muted-foreground">{card.hint}</p>
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold">Creator applications</h2>
            <p className="text-sm text-muted-foreground">
              Approve creators so they can publish services on Craftsy.
            </p>
          </div>
          <Link
            href="/admin/creators"
            className="text-sm font-semibold text-primary hover:underline"
          >
            Manage creators
          </Link>
        </div>

        {overview.pendingCreators.length === 0 ? (
          <EmptyState
            icon={<BadgeCheck aria-hidden />}
            title="No pending applications"
            description="New creator applications will appear here for review."
            className="py-8"
          />
        ) : (
          <ul className="flex flex-col gap-3">
            {overview.pendingCreators.map((creator) => (
              <li
                key={creator.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-card"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="font-semibold">{creator.displayName}</p>
                  <p className="text-sm text-muted-foreground">
                    {creator.headline}
                    {creator.city ? ` · ${creator.city}` : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {creator.email} · applied {formatDate(creator.createdAt)}
                  </p>
                </div>
                <CreatorReviewButtons creatorId={creator.id} status={creator.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold">Recent orders</h2>
            <p className="text-sm text-muted-foreground">
              The latest activity across the marketplace.
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="text-sm font-semibold text-primary hover:underline"
          >
            View all orders
          </Link>
        </div>

        {overview.recentOrders.length === 0 ? (
          <EmptyState
            title="No orders yet"
            description="Orders will appear here as soon as customers start buying."
            className="py-8"
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer → Creator</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overview.recentOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(order.createdAt)}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {order.customerName}
                      <span className="block text-xs text-muted-foreground">
                        → {order.creatorName}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-52 truncate text-sm">
                      {order.serviceTitle}
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatINR(order.amountInr)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </>
  );
}

export default async function AdminOverviewPage() {
  await requireAdmin();
  const admin = createAdminClient();

  return (
    <AdminShell
      title="Overview"
      description="Monitor users, creator approvals, orders and platform revenue."
    >
      {!admin ? <AdminSetupNotice /> : <AdminOverviewContent admin={admin} />}
    </AdminShell>
  );
}
