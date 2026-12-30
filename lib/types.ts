export type PackageTier = "basic" | "standard" | "premium";

export type OrderStatus =
  | "pending"
  | "accepted"
  | "in_progress"
  | "delivered"
  | "revision_requested"
  | "completed"
  | "cancelled";

export type PaymentStatus = "unpaid" | "created" | "paid" | "failed" | "refunded";

export type CreatorStatus = "pending" | "approved" | "rejected";

export type ServiceStatus = "draft" | "published" | "paused" | "flagged";

export type UserRole = "customer" | "creator" | "admin";

export type FileKind = "requirement" | "deliverable" | "revision_deliverable";

export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  serviceCount: number;
  isDemo: boolean;
};

export type PackageView = {
  id: string;
  tier: PackageTier;
  name: string;
  description: string;
  priceInr: number;
  deliveryDays: number;
  revisions: number;
  features: string[];
};

export type CreatorSummary = {
  id: string;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  headline: string;
  city: string | null;
  skills: string[];
  rating: number;
  reviewsCount: number;
  completedOrders: number;
  isDemo: boolean;
  isVerified: boolean;
};

export type CreatorDetail = CreatorSummary & {
  bio: string;
  joinedAt: string;
  portfolio: PortfolioItem[];
};

export type PortfolioItem = {
  id: string;
  title: string;
  description: string | null;
  mediaUrl: string;
  mediaType: "image" | "video";
  createdAt: string;
};

export type ReviewView = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  customerName: string;
  customerAvatarUrl: string | null;
  serviceTitle?: string;
  serviceId?: string;
};

export type ServiceCardView = {
  id: string;
  title: string;
  categorySlug: string;
  categoryName: string;
  categoryIcon: string;
  thumbnailUrl: string | null;
  creatorId: string;
  creatorUserId: string;
  creatorName: string;
  creatorAvatarUrl: string | null;
  rating: number;
  reviewsCount: number;
  startingPrice: number;
  deliveryDays: number;
  isBestSeller: boolean;
  isPopular: boolean;
  isFeatured: boolean;
  isDemo: boolean;
};

export type ServiceDetailView = ServiceCardView & {
  status: ServiceStatus;
  description: string;
  tags: string[];
  galleryUrls: string[];
  packages: PackageView[];
  creator: CreatorDetail;
  reviews: ReviewView[];
};

export type OrderFileView = {
  id: string;
  kind: FileKind;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  message: string | null;
  createdAt: string;
  uploaderName: string;
  url: string | null;
};

export type OrderReviewView = {
  id: string;
  rating: number;
  comment: string;
};

export type OrderMessageView = {
  id: string;
  body: string;
  createdAt: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl: string | null;
};

export type OrderView = {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  amountInr: number;
  platformFeeInr: number;
  creatorShareInr: number;
  packageTier: PackageTier;
  packageName: string;
  requirements: string;
  deliveryDays: number;
  revisionsLimit: number;
  revisionsUsed: number;
  createdAt: string;
  acceptedAt: string | null;
  deliveredAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  paidAt: string | null;
  serviceId: string;
  serviceTitle: string;
  serviceThumbnailUrl: string | null;
  customerId: string;
  customerName: string;
  customerAvatarUrl: string | null;
  creatorId: string;
  creatorUserId: string;
  creatorName: string;
  creatorAvatarUrl: string | null;
  hasReview: boolean;
  review: OrderReviewView | null;
};

export type NotificationView = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

export type ProfileView = {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  phone: string | null;
  role: UserRole;
  isSuspended: boolean;
};

export type CreatorProfileView = {
  id: string;
  userId: string;
  headline: string;
  bio: string;
  skills: string[];
  city: string | null;
  status: CreatorStatus;
};

export type ServiceManageView = {
  id: string;
  title: string;
  status: ServiceStatus;
  categoryId: string;
  categoryName: string;
  thumbnailUrl: string | null;
  description: string;
  tags: string[];
  galleryUrls: string[];
  startingPrice: number;
  packages: PackageView[];
  ordersCount: number;
  createdAt: string;
};

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };
