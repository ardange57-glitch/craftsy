import { Check, CircleX } from "lucide-react";
import { buildOrderTimeline } from "@/lib/orders";
import { formatDateTime } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function OrderTimeline({
  order,
}: {
  order: {
    status: OrderStatus;
    createdAt: string;
    acceptedAt: string | null;
    deliveredAt: string | null;
    completedAt: string | null;
    cancelledAt: string | null;
  };
}) {
  if (order.status === "cancelled") {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
        <CircleX className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
        <div>
          <p className="font-semibold text-foreground">Order cancelled</p>
          <p className="text-sm text-muted-foreground">
            Cancelled on {formatDateTime(order.cancelledAt)}. Any payment for this order is
            refunded to the original payment method.
          </p>
        </div>
      </div>
    );
  }

  const steps = buildOrderTimeline(order);

  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => (
        <li key={step.key} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                step.state === "done" && "border-success bg-success text-success-foreground",
                step.state === "current" &&
                  "border-primary bg-primary text-primary-foreground ring-4 ring-primary/15",
                step.state === "upcoming" &&
                  "border-border bg-muted text-muted-foreground",
              )}
              aria-hidden
            >
              {step.state === "done" ? <Check className="size-3.5" /> : index + 1}
            </span>
            {index < steps.length - 1 ? (
              <span
                className={cn(
                  "my-1 w-px flex-1",
                  step.state === "done" ? "bg-success/40" : "bg-border",
                )}
                aria-hidden
              />
            ) : null}
          </div>
          <div className={cn("min-w-0", index < steps.length - 1 ? "pb-5" : "")}>
            <p
              className={cn(
                "text-sm font-semibold leading-7",
                step.state === "upcoming" ? "text-muted-foreground" : "text-foreground",
              )}
            >
              {step.label}
              {step.state === "current" ? (
                <span className="sr-only"> (current step)</span>
              ) : null}
            </p>
            <p className="text-xs text-muted-foreground">{step.caption}</p>
            {step.at && step.state !== "upcoming" ? (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {formatDateTime(step.at)}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
