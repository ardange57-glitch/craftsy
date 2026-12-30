import type {
  CreatorStatus,
  OrderStatus,
  PackageTier,
  PaymentStatus,
  ServiceStatus,
} from "./types";

export const SITE_NAME = "Craftsy";
export const SITE_TAGLINE = "Your Vision. Our Creators.";

/** Platform commission on every order (15%). Creators keep the remaining 85%. */
export const COMMISSION_RATE = 0.15;

export const DEMO_NOTICE =
  "Supabase is not connected yet — you are browsing the bundled demo catalog. Add the Supabase environment variables to enable accounts, orders and uploads.";

export type Tone = "neutral" | "primary" | "info" | "success" | "warning" | "danger";

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string; tone: Tone }
> = {
  pending: {
    label: "Pending",
    description: "Waiting for the creator to accept your order.",
    tone: "warning",
  },
  accepted: {
    label: "Accepted",
    description: "The creator accepted the order and will start shortly.",
    tone: "info",
  },
  in_progress: {
    label: "In Progress",
    description: "Your order is being worked on.",
    tone: "primary",
  },
  delivered: {
    label: "Delivered",
    description: "Your files are ready to review.",
    tone: "info",
  },
  revision_requested: {
    label: "Revision Requested",
    description: "The creator is working on your revision.",
    tone: "warning",
  },
  completed: {
    label: "Completed",
    description: "Order completed and payment settled with the creator.",
    tone: "success",
  },
  cancelled: {
    label: "Cancelled",
    description: "This order was cancelled.",
    tone: "danger",
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; tone: Tone }
> = {
  unpaid: { label: "Payment pending", tone: "warning" },
  created: { label: "Payment initiated", tone: "info" },
  paid: { label: "Paid", tone: "success" },
  failed: { label: "Payment failed", tone: "danger" },
  refunded: { label: "Refunded", tone: "neutral" },
};

export const CREATOR_STATUS_META: Record<
  CreatorStatus,
  { label: string; description: string; tone: Tone }
> = {
  pending: {
    label: "Under review",
    description:
      "Our team is reviewing your profile. You can keep building your services as drafts in the meantime.",
    tone: "warning",
  },
  approved: {
    label: "Approved",
    description: "Your creator profile is live on Craftsy.",
    tone: "success",
  },
  rejected: {
    label: "Needs changes",
    description:
      "Your profile was not approved. Update your details and contact support to request a review.",
    tone: "danger",
  },
};

export const SERVICE_STATUS_META: Record<
  ServiceStatus,
  { label: string; tone: Tone }
> = {
  draft: { label: "Draft", tone: "neutral" },
  published: { label: "Published", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  flagged: { label: "Flagged", tone: "danger" },
};

export const TIER_META: Record<
  PackageTier,
  { label: string; blurb: string }
> = {
  basic: { label: "Basic", blurb: "A focused, budget-friendly starting point." },
  standard: { label: "Standard", blurb: "The most popular balance of scope and speed." },
  premium: { label: "Premium", blurb: "Maximum scope, extras and polish." },
};

export const TIERS: PackageTier[] = ["basic", "standard", "premium"];

export const SKILL_SUGGESTIONS = [
  "Premiere Pro",
  "After Effects",
  "CapCut",
  "DaVinci Resolve",
  "Photoshop",
  "Illustrator",
  "Figma",
  "Canva Pro",
  "Lightroom",
  "Logo Design",
  "Brand Identity",
  "Thumbnail Design",
  "Motion Graphics",
  "Product Retouching",
  "Reels Editing",
  "Colour Grading",
];

export const CATEGORY_ICON_NAMES = [
  "Film",
  "Clapperboard",
  "Palette",
  "MonitorPlay",
  "Image",
  "PenTool",
  "Share2",
  "Sparkles",
] as const;

export const SERVICE_SORT_OPTIONS = [
  { value: "popular", label: "Most popular" },
  { value: "rating", label: "Top rated" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest first" },
] as const;

export const SERVICE_SORT_VALUES = SERVICE_SORT_OPTIONS.map((option) => option.value);

export const MAX_GALLERY_IMAGES = 6;
export const MAX_PORTFOLIO_ITEMS = 24;
export const MAX_ORDER_FILES = 5;
export const SIGNED_URL_TTL_SECONDS = 300;
