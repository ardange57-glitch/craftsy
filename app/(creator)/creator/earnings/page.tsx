import type { Metadata } from "next";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { CreatorShell } from "@/components/shells/creator-shell";
import { OrderStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireCreator } from "@/lib/auth";
import { COMMISSION_RATE } from "@/lib/constants";
import { listOrders, summarizeCreatorOrders } from "@/lib/data/orders";
import { formatDate, formatINR } from "@/lib/format";

export const metadata: Metadata = {
  title: "Earnings",
  robots: { index: false },
};

export default async function CreatorEarningsPage() {
  const viewer = await requireCreator();
  const allOrders = await listOrders(viewer.supabase);
  const orders = allOrders.filter((order) => order.creatorId === viewer.creator.id);
  const stats = summarizeCreatorOrders(orders);

  const settledOrders = orders.filter(
    (order) => order.paymentStatus === "paid" && order.status !== "cancelled",
  );
  const lifetimeGross = settledOrders.reduce((sum, order) => sum + order.amountInr, 0);
  const commissionRate = Math.round(COMMISSION_RATE * 100);

  const cards = [
    {
      label: "Earned from completed orders",
      value: formatINR(stats.totalEarnedInr),
      hint: "Your 85% share, ready for settlement",
    },
    {
      label: "Pending clearance",
      value: formatINR(stats.pendingClearanceInr),
      hint: "Paid orders not yet approved by the customer",
    },
    {
      label: "Lifetime order value",
      value: formatINR(lifetimeGross),
      hint: "Paid orders including platform fee",
    },
  ];

  return (
    <CreatorShell
      title="Earnings"
      description={`You keep ${100 - commissionRate}% of every completed order. Craftsy's ${commissionRate}% platform fee is shown per order below.`}
    >
      <section
        aria-label="Earnings summary"
        className="grid gap-4 sm:grid-cols-3"
      >
        {cards.map((card) => (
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

      {settledOrders.length === 0 ? (
        <EmptyState
          icon={<Wallet aria-hidden />}
          title="No paid orders yet"
          description="Once a customer pays for one of your services, the order and your 85% share will show up here."
          action={
            <Button asChild>
              <Link href="/creator/services">View my services</Link>
            </Button>
          }
        />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Order total</TableHead>
                  <TableHead className="text-right">Fee ({commissionRate}%)</TableHead>
                  <TableHead className="text-right">Your share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {settledOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <Link
                        href={`/creator/orders/${order.id}`}
                        className="font-mono text-xs font-semibold hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(order.completedAt ?? order.deliveredAt ?? order.createdAt)}
                      </p>
                    </TableCell>
                    <TableCell className="max-w-56">
                      <p className="truncate text-sm font-medium">{order.serviceTitle}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {order.customerName}
                      </p>
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-right">{formatINR(order.amountInr)}</TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      − {formatINR(order.platformFeeInr)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatINR(order.creatorShareInr)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
            Figures include every paid order that has not been cancelled. Completed orders
            are ready for settlement; in-progress orders clear once the customer approves
            the delivery.
          </p>
        </section>
      )}
    </CreatorShell>
  );
}
