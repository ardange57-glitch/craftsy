import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Info } from "lucide-react";
import { MediaPreview } from "@/components/media-preview";
import { OrderTimeline } from "@/components/order-timeline";
import { DeliverOrderForm } from "@/components/orders/deliver-form";
import {
  OrderFilesCard,
  OrderRequirementsCard,
  OrderSummaryCard,
  OrderThread,
} from "@/components/orders/order-parts";
import {
  AcceptOrderButton,
  CancelOrderButton,
  StartOrderButton,
} from "@/components/orders/order-status-actions";
import { CreatorShell } from "@/components/shells/creator-shell";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireCreator } from "@/lib/auth";
import { getOrder, getOrderFiles, getOrderMessages } from "@/lib/data/orders";
import { isSupabaseConfigured } from "@/lib/env";
import { formatDateTime, formatINR } from "@/lib/format";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false },
};

export default async function CreatorOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const viewer = await requireCreator();
  const order = await getOrder(viewer.supabase, id);
  if (!order || order.creatorUserId !== viewer.user.id) notFound();

  const [files, messages] = await Promise.all([
    getOrderFiles(viewer.supabase, order.id),
    getOrderMessages(viewer.supabase, order.id),
  ]);

  const uploadsEnabled = isSupabaseConfigured();
  const paid = order.paymentStatus === "paid";
  const isRevision = order.status === "revision_requested";
  const remainingRevisions = Math.max(0, order.revisionsLimit - order.revisionsUsed);

  return (
    <CreatorShell
      eyebrow="Order details"
      title={order.serviceTitle}
      description={`Order ${order.orderNumber} · customer ${order.customerName}`}
    >
      <Link
        href="/creator/orders"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to orders
      </Link>

      <section className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6 lg:flex-row lg:items-start">
        <div className="flex flex-1 flex-col gap-4">
          <div className="flex flex-wrap items-start gap-4">
            <MediaPreview
              src={order.serviceThumbnailUrl}
              alt={order.serviceTitle}
              className="aspect-[4/3] w-28 shrink-0 rounded-xl border border-border"
              sizes="112px"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={order.status} />
                <PaymentStatusBadge status={order.paymentStatus} />
              </div>
              <Link
                href={`/services/${order.serviceId}`}
                className="font-heading text-lg font-bold leading-snug hover:underline"
              >
                {order.serviceTitle}
              </Link>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <UserAvatar
                    name={order.customerName}
                    src={order.customerAvatarUrl}
                    className="size-6"
                  />
                  Customer: <span className="font-semibold text-foreground">{order.customerName}</span>
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {order.packageName} · order total {formatINR(order.amountInr)} · you earn{" "}
                {formatINR(order.creatorShareInr)}
              </p>
            </div>
          </div>
        </div>

        <div className="w-full shrink-0 rounded-2xl bg-surface-soft p-4 lg:w-80">
          <h2 className="mb-3 font-heading text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Progress
          </h2>
          <OrderTimeline order={order} />
        </div>
      </section>

      {order.status === "pending" && paid ? (
        <section className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-accent/40 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-heading text-lg font-bold">New paid order — accept it?</h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Payment of {formatINR(order.amountInr)} is confirmed. Accept the order so{" "}
              {order.customerName} knows you&apos;re on it, then start when you&apos;re ready.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AcceptOrderButton orderId={order.id} />
            <CancelOrderButton orderId={order.id} actor="creator" paid />
          </div>
        </section>
      ) : null}

      {order.status === "pending" && !paid ? (
        <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <Clock className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
            <div>
              <h2 className="font-heading text-lg font-bold">
                Waiting for the customer&apos;s payment
              </h2>
              <p className="text-sm text-muted-foreground">
                You can accept this order once {order.customerName}&apos;s payment is
                confirmed. You&apos;ll be notified when that happens.
              </p>
            </div>
          </div>
          <CancelOrderButton orderId={order.id} actor="creator" />
        </section>
      ) : null}

      {order.status === "accepted" ? (
        <section className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-accent/40 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-heading text-lg font-bold">Ready to start?</h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Mark the order as in progress when you begin working. Deliver within{" "}
              {order.deliveryDays} {order.deliveryDays === 1 ? "day" : "days"} of starting.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StartOrderButton orderId={order.id} />
            <CancelOrderButton orderId={order.id} actor="creator" paid />
          </div>
        </section>
      ) : null}

      {order.status === "in_progress" || isRevision ? (
        <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-heading text-lg font-bold">
              {isRevision ? "Send the revised delivery" : "Deliver your work"}
            </h2>
            <p className="max-w-2xl text-sm text-muted-foreground">
              {isRevision
                ? `${order.customerName} requested a revision. Upload the updated files and a short note explaining what changed.`
                : `Upload the finished files and a delivery note for ${order.customerName}. They will review and either approve the order or request a revision.`}
            </p>
            {isRevision ? (
              <p className="text-xs text-muted-foreground">
                Revisions used: {order.revisionsUsed} of {order.revisionsLimit} ·{" "}
                {remainingRevisions} left after this request
              </p>
            ) : null}
          </div>
          <DeliverOrderForm
            orderId={order.id}
            userId={viewer.user.id}
            uploadsEnabled={uploadsEnabled}
            kind={isRevision ? "revision_deliverable" : "deliverable"}
            isRevision={isRevision}
          />
        </section>
      ) : null}

      {order.status === "delivered" ? (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>Delivery sent — waiting for customer approval</AlertTitle>
          <AlertDescription>
            Delivered on {formatDateTime(order.deliveredAt)}. If {order.customerName}{" "}
            requests a revision, you&apos;ll see it here and can send updated files.
          </AlertDescription>
        </Alert>
      ) : null}

      {order.status === "completed" ? (
        <Alert className="border-success/30 bg-success/5">
          <Info className="text-success" aria-hidden />
          <AlertTitle>Order completed</AlertTitle>
          <AlertDescription>
            Completed on {formatDateTime(order.completedAt)}. Your share of{" "}
            {formatINR(order.creatorShareInr)} is included in your earnings.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <OrderRequirementsCard order={order} />
          <OrderFilesCard
            files={files}
            emptyCopy="No files yet. The customer's reference files and your deliverables will appear here."
          />
        </div>
        <aside className="h-fit">
          <OrderSummaryCard order={order} perspective="creator" />
        </aside>
      </div>

      <OrderThread
        orderId={order.id}
        messages={messages}
        currentUserId={viewer.user.id}
      />
    </CreatorShell>
  );
}
