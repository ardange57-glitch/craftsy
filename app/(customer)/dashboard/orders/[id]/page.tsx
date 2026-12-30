import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Info } from "lucide-react";
import { MediaPreview } from "@/components/media-preview";
import { OrderTimeline } from "@/components/order-timeline";
import {
  OrderFilesCard,
  OrderRequirementsCard,
  OrderSummaryCard,
  OrderThread,
} from "@/components/orders/order-parts";
import {
  ApproveOrderButton,
  CancelOrderButton,
} from "@/components/orders/order-status-actions";
import { PayNowButton } from "@/components/orders/pay-now-button";
import { RequestRevisionForm } from "@/components/orders/revision-form";
import { ReviewForm } from "@/components/orders/review-form";
import { RatingStars } from "@/components/rating-stars";
import { CustomerShell } from "@/components/shells/customer-shell";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { requireUser } from "@/lib/auth";
import { getOrder, getOrderFiles, getOrderMessages } from "@/lib/data/orders";
import { isRazorpayConfigured } from "@/lib/env";
import { formatDateTime, formatINR } from "@/lib/format";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false },
};

export default async function CustomerOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const viewer = await requireUser(`/dashboard/orders/${id}`);
  const order = await getOrder(viewer.supabase, id);
  if (!order || order.customerId !== viewer.user.id) notFound();

  const [files, messages] = await Promise.all([
    getOrderFiles(viewer.supabase, order.id),
    getOrderMessages(viewer.supabase, order.id),
  ]);

  const razorpayReady = isRazorpayConfigured();
  const needsPayment = order.status === "pending" && order.paymentStatus !== "paid";
  const remainingRevisions = Math.max(0, order.revisionsLimit - order.revisionsUsed);

  return (
    <CustomerShell
      eyebrow="Order details"
      title={order.serviceTitle}
      description={`Order ${order.orderNumber} · placed ${formatDateTime(order.createdAt)}`}
      nextPath={`/dashboard/orders/${order.id}`}
    >
      <Link
        href="/dashboard/orders"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to my orders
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
                    name={order.creatorName}
                    src={order.creatorAvatarUrl}
                    className="size-6"
                  />
                  Creator:{" "}
                  <Link
                    href={`/creators/${order.creatorId}`}
                    className="font-semibold text-foreground hover:underline"
                  >
                    {order.creatorName}
                  </Link>
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {order.packageName} · {formatINR(order.amountInr)}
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

      {needsPayment ? (
        <section className="flex flex-col gap-4 rounded-2xl border border-primary/25 bg-accent/40 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-heading text-lg font-bold">
              Complete payment to get started
            </h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              Your order is saved as Pending. Pay {formatINR(order.amountInr)} securely
              with Razorpay — {order.creatorName} can accept as soon as payment is
              confirmed.
            </p>
            {order.paymentStatus === "failed" ? (
              <p className="text-sm font-medium text-destructive">
                Your last payment attempt did not go through. No money was taken — try
                again.
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {razorpayReady ? (
              <PayNowButton orderId={order.id} amountLabel={formatINR(order.amountInr)} />
            ) : (
              <Alert className="max-w-sm">
                <Info aria-hidden />
                <AlertTitle>Payments not configured</AlertTitle>
                <AlertDescription>
                  Add NEXT_PUBLIC_RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable
                  Razorpay checkout.
                </AlertDescription>
              </Alert>
            )}
            <CancelOrderButton orderId={order.id} actor="customer" />
          </div>
        </section>
      ) : null}

      {order.status === "pending" && order.paymentStatus === "paid" ? (
        <section className="flex flex-col gap-3 rounded-2xl border border-info/25 bg-info/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <Clock className="mt-0.5 size-5 shrink-0 text-info" aria-hidden />
            <div>
              <h2 className="font-heading text-lg font-bold">Payment received</h2>
              <p className="text-sm text-muted-foreground">
                Waiting for {order.creatorName} to accept your order. You&apos;ll see the
                status update right here.
              </p>
            </div>
          </div>
          <CancelOrderButton orderId={order.id} actor="customer" paid />
        </section>
      ) : null}

      {["accepted", "in_progress", "revision_requested"].includes(order.status) ? (
        <Alert>
          <Info aria-hidden />
          <AlertTitle>
            {order.status === "accepted"
              ? "The creator accepted your order"
              : order.status === "revision_requested"
                ? "Revision in progress"
                : "Your order is in progress"}
          </AlertTitle>
          <AlertDescription>
            {order.status === "accepted"
              ? `${order.creatorName} will start working shortly. You'll be notified when files are delivered.`
              : order.status === "revision_requested"
                ? `${order.creatorName} is updating the delivery based on your feedback.`
                : `${order.creatorName} is working on your order. You'll be notified when the delivery is ready.`}
          </AlertDescription>
        </Alert>
      ) : null}

      {order.status === "delivered" ? (
        <section className="flex flex-col gap-5 rounded-2xl border border-info/25 bg-info/5 p-5 sm:p-6">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-heading text-lg font-bold">
              Your delivery is ready to review
            </h2>
            <p className="text-sm text-muted-foreground">
              Download the files below. If everything looks good, approve and complete the
              order. Otherwise, request a revision with clear notes.
            </p>
          </div>
          <div>
            <ApproveOrderButton orderId={order.id} />
          </div>
          <div className="border-t border-border pt-5">
            <h3 className="mb-3 font-heading text-base font-bold">Request a revision</h3>
            <RequestRevisionForm
              orderId={order.id}
              remainingRevisions={remainingRevisions}
            />
          </div>
        </section>
      ) : null}

      {order.status === "completed" ? (
        order.hasReview && order.review ? (
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <h2 className="font-heading text-lg font-bold">Your review</h2>
            <RatingStars rating={order.review.rating} size="md" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              {order.review.comment}
            </p>
          </section>
        ) : (
          <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <div>
              <h2 className="font-heading text-lg font-bold">How did it go?</h2>
              <p className="text-sm text-muted-foreground">
                Leave a review for {order.creatorName}. It helps other customers choose
                with confidence.
              </p>
            </div>
            <ReviewForm orderId={order.id} />
          </section>
        )
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <OrderRequirementsCard order={order} />
          <OrderFilesCard
            files={files}
            emptyCopy="No files shared yet. Deliverables will appear here when the creator delivers."
          />
        </div>
        <aside className="h-fit">
          <OrderSummaryCard order={order} perspective="customer" />
        </aside>
      </div>

      <OrderThread
        orderId={order.id}
        messages={messages}
        currentUserId={viewer.user.id}
      />
    </CustomerShell>
  );
}
