import type { Metadata } from "next";
import type { SupabaseClient } from "@supabase/supabase-js";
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
import { listAdminOrders } from "@/lib/data/admin";
import { formatDate, formatINR } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "All orders",
  robots: { index: false },
};

async function OrdersContent({ admin }: { admin: SupabaseClient }) {
  const orders = await listAdminOrders(admin);
  const settled = orders.filter(
    (order) => order.paymentStatus === "paid" && order.status !== "cancelled",
  );
  const gmv = settled.reduce((sum, order) => sum + order.amountInr, 0);
  const commission = settled.reduce((sum, order) => sum + order.platformFeeInr, 0);
  const payouts = settled.reduce((sum, order) => sum + order.creatorShareInr, 0);

  const cards = [
    { label: "Gross order value", value: formatINR(gmv) },
    { label: "Platform commission", value: formatINR(commission) },
    { label: "Creator payouts", value: formatINR(payouts) },
  ];

  return (
    <>
      <section aria-label="Order revenue" className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-card"
          >
            <p className="text-sm font-medium text-muted-foreground">{card.label}</p>
            <p className="font-heading text-2xl font-extrabold">{card.value}</p>
            <p className="text-xs text-muted-foreground">
              Paid, non-cancelled orders
            </p>
          </div>
        ))}
      </section>

      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Every order placed on Craftsy will be listed here with payment and payout details."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Creator</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Fee</TableHead>
                <TableHead className="text-right">Creator share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell>
                    <p className="font-mono text-xs font-semibold">{order.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(order.createdAt)}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm">{order.customerName}</TableCell>
                  <TableCell className="text-sm">{order.creatorName}</TableCell>
                  <TableCell className="max-w-48 truncate text-sm">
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
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {formatINR(order.platformFeeInr)}
                  </TableCell>
                  <TableCell className="text-right text-sm font-medium">
                    {formatINR(order.creatorShareInr)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}

export default async function AdminOrdersPage() {
  await requireAdmin();
  const admin = createAdminClient();

  return (
    <AdminShell
      title="Orders"
      description="Every order on the platform with its payment state, commission and creator payout."
    >
      {!admin ? <AdminSetupNotice /> : <OrdersContent admin={admin} />}
    </AdminShell>
  );
}
