import { Badge } from "@/components/ui/badge";
import {
  CREATOR_STATUS_META,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  SERVICE_STATUS_META,
  type Tone,
} from "@/lib/constants";
import type {
  CreatorStatus,
  OrderStatus,
  PaymentStatus,
  ServiceStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-accent text-accent-foreground",
  info: "bg-info/10 text-info",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
};

export function StatusBadge({
  label,
  tone,
  className,
}: {
  label: string;
  tone: Tone;
  className?: string;
}) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "h-6 rounded-full px-2.5 text-xs font-semibold",
        TONE_CLASS[tone],
        className,
      )}
    >
      {label}
    </Badge>
  );
}

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const meta = ORDER_STATUS_META[status];
  return <StatusBadge label={meta.label} tone={meta.tone} className={className} />;
}

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const meta = PAYMENT_STATUS_META[status];
  return <StatusBadge label={meta.label} tone={meta.tone} className={className} />;
}

export function CreatorStatusBadge({
  status,
  className,
}: {
  status: CreatorStatus;
  className?: string;
}) {
  const meta = CREATOR_STATUS_META[status];
  return <StatusBadge label={meta.label} tone={meta.tone} className={className} />;
}

export function ServiceStatusBadge({
  status,
  className,
}: {
  status: ServiceStatus;
  className?: string;
}) {
  const meta = SERVICE_STATUS_META[status];
  return <StatusBadge label={meta.label} tone={meta.tone} className={className} />;
}
