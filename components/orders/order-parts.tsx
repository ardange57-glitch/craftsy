import type { ReactNode } from "react";
import { Download, FileText } from "lucide-react";
import { OrderMessageForm } from "@/components/orders/revision-form";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { PaymentStatusBadge } from "@/components/status-badge";
import { TIER_META } from "@/lib/constants";
import {
  formatDateTime,
  formatDeliveryDays,
  formatFileSize,
  formatINR,
} from "@/lib/format";
import type {
  FileKind,
  OrderFileView,
  OrderMessageView,
  OrderView,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const KIND_LABEL: Record<FileKind, string> = {
  requirement: "Reference from customer",
  deliverable: "Deliverable",
  revision_deliverable: "Revised deliverable",
};

export function OrderFilesCard({
  files,
  emptyCopy = "No files have been shared on this order yet.",
}: {
  files: OrderFileView[];
  emptyCopy?: string;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold">Files</h2>
        <span className="text-xs text-muted-foreground">
          Download links refresh each time you open this page
        </span>
      </div>

      {files.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyCopy}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft p-3"
            >
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <FileText className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{file.fileName}</p>
                  <p className="text-xs text-muted-foreground">
                    {KIND_LABEL[file.kind]} · {file.uploaderName} ·{" "}
                    {formatFileSize(file.sizeBytes)} · {formatDateTime(file.createdAt)}
                  </p>
                  {file.message ? (
                    <p className="mt-1 whitespace-pre-line text-xs text-muted-foreground">
                      {file.message}
                    </p>
                  ) : null}
                </div>
              </div>

              {file.url ? (
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground outline-none transition hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <Download className="size-3.5" aria-hidden />
                  Download
                </a>
              ) : (
                <Badge variant="outline" className="text-muted-foreground">
                  Link expired — refresh the page
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SummaryRow({
  label,
  children,
  emphasis,
}: {
  label: string;
  children: ReactNode;
  emphasis?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={cn("text-muted-foreground", emphasis && "font-medium text-foreground")}>
        {label}
      </dt>
      <dd
        className={cn(
          "text-right font-medium text-foreground",
          emphasis && "font-heading text-base font-extrabold",
        )}
      >
        {children}
      </dd>
    </div>
  );
}

export function OrderSummaryCard({
  order,
  perspective,
}: {
  order: OrderView;
  perspective: "customer" | "creator";
}) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="font-heading text-lg font-bold">Order summary</h2>
      <dl className="flex flex-col gap-3 text-sm">
        <SummaryRow label="Package">
          {order.packageName}
          <span className="block text-xs font-normal text-muted-foreground">
            {TIER_META[order.packageTier].label}
          </span>
        </SummaryRow>
        <SummaryRow label="Delivery time">{formatDeliveryDays(order.deliveryDays)}</SummaryRow>
        <SummaryRow label="Revisions">
          {order.revisionsUsed} of {order.revisionsLimit} used
        </SummaryRow>
        <Separator />
        <SummaryRow label="Order total" emphasis>
          {formatINR(order.amountInr)}
        </SummaryRow>
        {perspective === "creator" ? (
          <>
            <SummaryRow label="Platform fee (15%)">
              − {formatINR(order.platformFeeInr)}
            </SummaryRow>
            <SummaryRow label="Your share (85%)" emphasis>
              {formatINR(order.creatorShareInr)}
            </SummaryRow>
          </>
        ) : null}
        <Separator />
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Payment</dt>
          <dd>
            <PaymentStatusBadge status={order.paymentStatus} />
          </dd>
        </div>
        <SummaryRow label="Order placed">{formatDateTime(order.createdAt)}</SummaryRow>
        {order.paidAt ? (
          <SummaryRow label="Paid on">{formatDateTime(order.paidAt)}</SummaryRow>
        ) : null}
        {order.deliveredAt ? (
          <SummaryRow label="Last delivered">{formatDateTime(order.deliveredAt)}</SummaryRow>
        ) : null}
        {order.completedAt ? (
          <SummaryRow label="Completed">{formatDateTime(order.completedAt)}</SummaryRow>
        ) : null}
      </dl>
    </section>
  );
}

export function OrderRequirementsCard({ order }: { order: OrderView }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="font-heading text-lg font-bold">Project brief</h2>
      <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
        {order.requirements}
      </p>
    </section>
  );
}

export function OrderThread({
  orderId,
  messages,
  currentUserId,
}: {
  orderId: string;
  messages: OrderMessageView[];
  currentUserId: string;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="font-heading text-lg font-bold">Order conversation</h2>

      {messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No messages yet. Use this thread for questions, links or notes about this order.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {messages.map((message) => {
            const mine = message.senderId === currentUserId;
            return (
              <li
                key={message.id}
                className={cn("flex gap-3", mine && "flex-row-reverse")}
              >
                <UserAvatar
                  name={message.senderName}
                  src={message.senderAvatarUrl}
                  className="size-8"
                />
                <div
                  className={cn(
                    "flex max-w-[85%] flex-col gap-1 rounded-2xl px-3.5 py-2.5 text-sm",
                    mine ? "bg-accent text-accent-foreground" : "bg-surface-soft",
                  )}
                >
                  <p className="text-xs font-semibold">
                    {mine ? "You" : message.senderName}
                    <span className="ml-1.5 font-normal text-muted-foreground">
                      {formatDateTime(message.createdAt)}
                    </span>
                  </p>
                  <p className="whitespace-pre-line leading-relaxed">{message.body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <OrderMessageForm orderId={orderId} />
    </section>
  );
}
