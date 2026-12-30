import type { OrderStatus } from "./types";

export type OrderActor = "customer" | "creator";

/**
 * The single source of truth for order status transitions. Mirrored by the
 * `enforce_order_status_transition` trigger in supabase/migrations so the rule
 * holds even if someone calls the REST API directly.
 */
const TRANSITIONS: Record<
  OrderStatus,
  Partial<Record<OrderStatus, OrderActor[]>>
> = {
  pending: {
    accepted: ["creator"],
    cancelled: ["customer", "creator"],
  },
  accepted: {
    in_progress: ["creator"],
    cancelled: ["creator"],
  },
  in_progress: {
    delivered: ["creator"],
  },
  revision_requested: {
    in_progress: ["creator"],
    delivered: ["creator"],
  },
  delivered: {
    completed: ["customer"],
    revision_requested: ["customer"],
  },
  completed: {},
  cancelled: {},
};

export function canTransition(
  from: OrderStatus,
  to: OrderStatus,
  actor: OrderActor,
) {
  return TRANSITIONS[from]?.[to]?.includes(actor) ?? false;
}

export function allowedNextStatuses(from: OrderStatus, actor: OrderActor) {
  return Object.entries(TRANSITIONS[from] ?? {})
    .filter(([, actors]) => actors?.includes(actor))
    .map(([status]) => status as OrderStatus);
}

export function isTerminalStatus(status: OrderStatus) {
  return status === "completed" || status === "cancelled";
}

/** Statuses where the creator still has work to do. */
export const CREATOR_ACTIVE_STATUSES: OrderStatus[] = [
  "pending",
  "accepted",
  "in_progress",
  "revision_requested",
];

/** Statuses where the ball is in the customer's court. */
export const CUSTOMER_ACTION_STATUSES: OrderStatus[] = [
  "delivered",
  "pending",
];

export type TimelineStep = {
  key: string;
  label: string;
  caption: string;
  state: "done" | "current" | "upcoming";
  at: string | null;
};

/**
 * Maps an order onto the five-step delivery timeline shown in the UI.
 * `revision_requested` sits on the "In progress" step with its own caption.
 */
export function buildOrderTimeline(order: {
  status: OrderStatus;
  createdAt: string;
  acceptedAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
}): TimelineStep[] {
  const currentIndex = {
    pending: 0,
    accepted: 1,
    in_progress: 2,
    revision_requested: 2,
    delivered: 3,
    completed: 4,
    cancelled: 0,
  }[order.status];

  const steps: Omit<TimelineStep, "state">[] = [
    {
      key: "placed",
      label: "Order placed",
      caption: "Brief and requirements shared",
      at: order.createdAt,
    },
    {
      key: "accepted",
      label: "Accepted",
      caption: "Creator confirmed the order",
      at: order.acceptedAt,
    },
    {
      key: "in_progress",
      label:
        order.status === "revision_requested" ? "Revision in progress" : "In progress",
      caption:
        order.status === "revision_requested"
          ? "Creator is applying your feedback"
          : "Creator is working on your order",
      at: null,
    },
    {
      key: "delivered",
      label: "Delivered",
      caption: "Files uploaded for your review",
      at: order.deliveredAt,
    },
    {
      key: "completed",
      label: "Completed",
      caption: "You approved the delivery",
      at: order.completedAt,
    },
  ];

  return steps.map((step, index) => ({
    ...step,
    state:
      order.status === "cancelled"
        ? "upcoming"
        : index < currentIndex
          ? "done"
          : index === currentIndex
            ? "current"
            : "upcoming",
  }));
}
