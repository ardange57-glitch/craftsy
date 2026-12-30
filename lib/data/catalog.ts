import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  demoCategories,
  demoCreators,
  demoReviewCount,
  demoServiceDetails,
} from "@/lib/demo/catalog";
import type {
  Category,
  CreatorDetail,
  CreatorSummary,
  PortfolioItem,
  ReviewView,
  ServiceCardView,
  ServiceDetailView,
  ServiceStatus,
} from "@/lib/types";

export type ServiceSort = "popular" | "rating" | "price_asc" | "price_desc" | "newest";

export type ServiceFilters = {
  q?: string;
  category?: string;
  sort?: ServiceSort;
  limit?: number;
};

type ServiceListingRow = {
  id: string;
  creator_id: string;
  category_id: string;
  title: string;
  description: string;
  thumbnail_url: string | null;
  gallery_urls: string[] | null;
  tags: string[] | null;
  status: ServiceStatus;
  is_featured: boolean;
  is_best_seller: boolean;
  is_popular: boolean;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  category_slug: string;
  category_name: string;
  category_icon: string;
  creator_user_id: string;
  creator_name: string;
  creator_avatar: string | null;
  creator_headline: string;
  creator_skills: string[] | null;
  creator_status: string;
  creator_city: string | null;
  creator_bio: string;
  creator_joined_at: string | null;
  rating: number | string | null;
  reviews_count: number | string | null;
  starting_price: number | string | null;
  delivery_days: number | string | null;
  creator_completed_orders: number | string | null;
};

type ServicePackageRow = {
  id: string;
  tier: "basic" | "standard" | "premium";
  name: string;
  description: string;
  price_inr: number;
  delivery_days: number;
  revisions: number;
  features: string[] | null;
};

type ReviewListingRow = {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
  customer_name: string | null;
  customer_avatar_url: string | null;
  service_id: string | null;
  service_title: string | null;
  creator_id: string | null;
};

type PortfolioRow = {
  id: string;
  title: string;
  description: string | null;
  media_url: string;
  media_type: "image" | "video";
  created_at: string;
};

type CreatorProfileRow = {
  id: string;
  user_id: string;
  headline: string;
  bio: string;
  skills: string[] | null;
  city: string | null;
  status: string;
  created_at: string;
};

/** Strip characters that would break PostgREST's `or` filter grammar. */
export function sanitizeSearchTerm(value: string) {
  return value
    .trim()
    .replace(/[,()%\\"'`;]/g, " ")
    .replace(/\s+/g, " ")
    .slice(0, 80);
}

function toNumber(value: number | string | null | undefined, fallback = 0) {
  const parsed = typeof value === "string" ? Number(value) : value;
  return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : fallback;
}

function roundRating(value: number) {
  return Math.round(value * 10) / 10;
}

function toCard(detail: ServiceDetailView): ServiceCardView {
  return {
    id: detail.id,
    title: detail.title,
    categorySlug: detail.categorySlug,
    categoryName: detail.categoryName,
    categoryIcon: detail.categoryIcon,
    thumbnailUrl: detail.thumbnailUrl,
    creatorId: detail.creatorId,
    creatorUserId: detail.creatorUserId,
    creatorName: detail.creatorName,
    creatorAvatarUrl: detail.creatorAvatarUrl,
    rating: detail.rating,
    reviewsCount: detail.reviewsCount,
    startingPrice: detail.startingPrice,
    deliveryDays: detail.deliveryDays,
    isBestSeller: detail.isBestSeller,
    isPopular: detail.isPopular,
    isFeatured: detail.isFeatured,
    isDemo: detail.isDemo,
  };
}

function mapServiceListing(row: ServiceListingRow): ServiceCardView {
  return {
    id: row.id,
    title: row.title,
    categorySlug: row.category_slug,
    categoryName: row.category_name,
    categoryIcon: row.category_icon,
    thumbnailUrl: row.thumbnail_url,
    creatorId: row.creator_id,
    creatorUserId: row.creator_user_id,
    creatorName: row.creator_name,
    creatorAvatarUrl: row.creator_avatar,
    rating: roundRating(toNumber(row.rating)),
    reviewsCount: toNumber(row.reviews_count),
    startingPrice: toNumber(row.starting_price),
    deliveryDays: toNumber(row.delivery_days),
    isBestSeller: row.is_best_seller,
    isPopular: row.is_popular,
    isFeatured: row.is_featured,
    isDemo: row.is_demo,
  };
}

function mapReviewRow(row: ReviewListingRow): ReviewView {
  return {
    id: row.id,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
    customerName: row.customer_name ?? "Craftsy customer",
    customerAvatarUrl: row.customer_avatar_url,
    serviceTitle: row.service_title ?? undefined,
    serviceId: row.service_id ?? undefined,
  };
}

function mapPortfolioRow(row: PortfolioRow): PortfolioItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    mediaUrl: row.media_url,
    mediaType: row.media_type,
    createdAt: row.created_at,
  };
}

function sortServices(list: ServiceCardView[], sort: ServiceSort = "popular") {
  const sorted = [...list];
  switch (sort) {
    case "rating":
      sorted.sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount);
      break;
    case "price_asc":
      sorted.sort((a, b) => a.startingPrice - b.startingPrice);
      break;
    case "price_desc":
      sorted.sort((a, b) => b.startingPrice - a.startingPrice);
      break;
    case "newest":
      sorted.reverse();
      break;
    default:
      sorted.sort(
        (a, b) =>
          b.reviewsCount - a.reviewsCount ||
          b.rating - a.rating ||
          Number(b.isBestSeller) - Number(a.isBestSeller),
      );
  }
  return sorted;
}

function filterDemoServiceCards(filters: ServiceFilters): ServiceCardView[] {
  const needle = filters.q ? sanitizeSearchTerm(filters.q).toLowerCase() : "";
  const details = demoServiceDetails.filter((service) => {
    if (filters.category && service.categorySlug !== filters.category) return false;
    if (!needle) return true;
    return [
      service.title,
      service.creatorName,
      service.categoryName,
      service.description,
      ...service.tags,
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle);
  });

  const cards = details.map(toCard);
  const sorted = sortServices(cards, filters.sort);
  return filters.limit ? sorted.slice(0, filters.limit) : sorted;
}

export async function getCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured()) return demoCategories;

  const supabase = await createClient();
  const [categoriesResult, servicesResult] = await Promise.all([
    supabase
      .from("categories")
      .select("id, slug, name, description, icon, sort_order, is_demo")
      .order("sort_order", { ascending: true }),
    supabase.from("service_listings").select("category_slug").eq("status", "published"),
  ]);

  if (categoriesResult.error || !categoriesResult.data) return [];

  const counts = new Map<string, number>();
  for (const row of (servicesResult.data ?? []) as { category_slug: string }[]) {
    counts.set(row.category_slug, (counts.get(row.category_slug) ?? 0) + 1);
  }

  return categoriesResult.data.map((row) => ({
    id: row.id as string,
    slug: row.slug as string,
    name: row.name as string,
    description: (row.description as string) ?? "",
    icon: (row.icon as string) ?? "Sparkles",
    sortOrder: (row.sort_order as number) ?? 0,
    serviceCount: counts.get(row.slug as string) ?? 0,
    isDemo: Boolean(row.is_demo),
  }));
}

export async function listServices(filters: ServiceFilters = {}): Promise<ServiceCardView[]> {
  if (!isSupabaseConfigured()) return filterDemoServiceCards(filters);

  const supabase = await createClient();
  const q = filters.q ? sanitizeSearchTerm(filters.q) : "";

  let query = supabase
    .from("service_listings")
    .select("*")
    .eq("status", "published");

  if (filters.category) query = query.eq("category_slug", filters.category);
  if (q) {
    query = query.or(
      `title.ilike.%${q}%,description.ilike.%${q}%,creator_name.ilike.%${q}%,category_name.ilike.%${q}%`,
    );
  }

  switch (filters.sort) {
    case "rating":
      query = query.order("rating", { ascending: false }).order("reviews_count", { ascending: false });
      break;
    case "price_asc":
      query = query.order("starting_price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("starting_price", { ascending: false });
      break;
    case "newest":
      query = query.order("created_at", { ascending: false });
      break;
    default:
      query = query.order("reviews_count", { ascending: false }).order("rating", { ascending: false });
  }

  if (filters.limit) query = query.limit(filters.limit);

  const { data, error } = await query;
  if (error || !data) return [];
  return (data as ServiceListingRow[]).map(mapServiceListing);
}

async function getCreatorFromRows(
  creatorId: string,
  rows: ServiceListingRow[],
  portfolio: PortfolioItem[],
): Promise<CreatorDetail | null> {
  if (rows.length === 0) {
    const supabase = await createClient();
    const { data: creator } = await supabase
      .from("creator_profiles")
      .select("id, user_id, headline, bio, skills, city, status, created_at")
      .eq("id", creatorId)
      .eq("status", "approved")
      .maybeSingle();
    if (!creator) return null;
    const cp = creator as CreatorProfileRow;
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, avatar_url")
      .eq("id", cp.user_id)
      .maybeSingle();

    return {
      id: cp.id,
      userId: cp.user_id,
      displayName: (profile?.full_name as string) ?? "Craftsy creator",
      avatarUrl: (profile?.avatar_url as string) ?? null,
      headline: cp.headline,
      city: cp.city,
      skills: cp.skills ?? [],
      rating: 0,
      reviewsCount: 0,
      completedOrders: 0,
      isDemo: false,
      isVerified: true,
      bio: cp.bio,
      joinedAt: cp.created_at,
      portfolio,
    };
  }

  const first = rows[0];
  const totalReviews = rows.reduce((sum, row) => sum + toNumber(row.reviews_count), 0);
  const weighted = rows.reduce(
    (sum, row) => sum + toNumber(row.rating) * toNumber(row.reviews_count),
    0,
  );

  return {
    id: first.creator_id,
    userId: first.creator_user_id,
    displayName: first.creator_name,
    avatarUrl: first.creator_avatar,
    headline: first.creator_headline,
    city: first.creator_city,
    skills: first.creator_skills ?? [],
    rating: totalReviews ? roundRating(weighted / totalReviews) : 0,
    reviewsCount: totalReviews,
    completedOrders: toNumber(first.creator_completed_orders),
    isDemo: first.is_demo,
    isVerified: true,
    bio: first.creator_bio,
    joinedAt: first.creator_joined_at ?? first.created_at,
    portfolio,
  };
}

export async function getServiceDetail(id: string): Promise<ServiceDetailView | null> {
  if (!isSupabaseConfigured()) {
    return demoServiceDetails.find((service) => service.id === id) ?? null;
  }

  const supabase = await createClient();
  const { data: row, error } = await supabase
    .from("service_listings")
    .select("*")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();

  if (error || !row) return null;
  const listing = row as ServiceListingRow;

  const [packagesRes, portfolioRes, reviewsRes, creatorRowsRes] = await Promise.all([
    supabase
      .from("service_packages")
      .select("id, tier, name, description, price_inr, delivery_days, revisions, features")
      .eq("service_id", id),
    supabase
      .from("portfolios")
      .select("id, title, description, media_url, media_type, created_at")
      .eq("creator_id", listing.creator_id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("review_listings")
      .select("*")
      .eq("service_id", id)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("service_listings").select("*").eq("creator_id", listing.creator_id).eq("status", "published"),
  ]);

  const portfolio = ((portfolioRes.data ?? []) as PortfolioRow[]).map(mapPortfolioRow);
  const creator = await getCreatorFromRows(
    listing.creator_id,
    (creatorRowsRes.data ?? []) as ServiceListingRow[],
    portfolio,
  );

  const tierOrder = { basic: 0, standard: 1, premium: 2 } as const;
  const packages = ((packagesRes.data ?? []) as ServicePackageRow[])
    .map((pkg) => ({
      id: pkg.id,
      tier: pkg.tier,
      name: pkg.name,
      description: pkg.description,
      priceInr: pkg.price_inr,
      deliveryDays: pkg.delivery_days,
      revisions: pkg.revisions,
      features: pkg.features ?? [],
    }))
    .sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier]);

  const card = mapServiceListing(listing);
  const reviews = ((reviewsRes.data ?? []) as ReviewListingRow[]).map(mapReviewRow);

  return {
    ...card,
    status: listing.status,
    description: listing.description,
    tags: listing.tags ?? [],
    galleryUrls: listing.gallery_urls ?? [],
    packages,
    creator:
      creator ??
      ({
        id: listing.creator_id,
        userId: listing.creator_user_id,
        displayName: listing.creator_name,
        avatarUrl: listing.creator_avatar,
        headline: listing.creator_headline,
        city: listing.creator_city,
        skills: listing.creator_skills ?? [],
        rating: card.rating,
        reviewsCount: card.reviewsCount,
        completedOrders: toNumber(listing.creator_completed_orders),
        isDemo: listing.is_demo,
        isVerified: true,
        bio: listing.creator_bio,
        joinedAt: listing.creator_joined_at ?? listing.created_at,
        portfolio: [],
      } satisfies CreatorDetail),
    reviews,
  };
}

export async function getCreatorDetail(creatorId: string): Promise<CreatorDetail | null> {
  if (!isSupabaseConfigured()) {
    return demoCreators.find((creator) => creator.id === creatorId) ?? null;
  }

  const supabase = await createClient();
  const { data: creatorData } = await supabase
    .from("creator_profiles")
    .select("id, user_id, headline, bio, skills, city, status, created_at")
    .eq("id", creatorId)
    .eq("status", "approved")
    .maybeSingle();

  if (!creatorData) return null;
  const cp = creatorData as CreatorProfileRow;

  const [rowsRes, portfolioRes] = await Promise.all([
    supabase.from("service_listings").select("*").eq("creator_id", creatorId).eq("status", "published"),
    supabase
      .from("portfolios")
      .select("id, title, description, media_url, media_type, created_at")
      .eq("creator_id", creatorId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(24),
  ]);

  const portfolio = ((portfolioRes.data ?? []) as PortfolioRow[]).map(mapPortfolioRow);
  const rows = (rowsRes.data ?? []) as ServiceListingRow[];

  if (rows.length > 0) {
    return getCreatorFromRows(creatorId, rows, portfolio);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, avatar_url")
    .eq("id", cp.user_id)
    .maybeSingle();

  return {
    id: cp.id,
    userId: cp.user_id,
    displayName: (profile?.full_name as string) ?? "Craftsy creator",
    avatarUrl: (profile?.avatar_url as string) ?? null,
    headline: cp.headline,
    city: cp.city,
    skills: cp.skills ?? [],
    rating: 0,
    reviewsCount: 0,
    completedOrders: 0,
    isDemo: false,
    isVerified: true,
    bio: cp.bio,
    joinedAt: cp.created_at,
    portfolio,
  };
}

export async function listCreatorServices(creatorId: string): Promise<ServiceCardView[]> {
  if (!isSupabaseConfigured()) {
    return demoServiceDetails.filter((service) => service.creatorId === creatorId).map(toCard);
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("service_listings")
    .select("*")
    .eq("creator_id", creatorId)
    .eq("status", "published")
    .order("reviews_count", { ascending: false });

  return ((data ?? []) as ServiceListingRow[]).map(mapServiceListing);
}

export async function listCreatorReviews(
  creatorId: string,
  limit = 12,
): Promise<ReviewView[]> {
  if (!isSupabaseConfigured()) {
    return demoServiceDetails
      .filter((service) => service.creatorId === creatorId)
      .flatMap((service) => service.reviews)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map((review) => ({
        ...review,
        serviceTitle: demoServiceDetails.find((s) => s.reviews.some((r) => r.id === review.id))?.title,
      }));
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("review_listings")
    .select("*")
    .eq("creator_id", creatorId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as ReviewListingRow[]).map(mapReviewRow);
}

function summarizeCreators(
  rows: { card: ServiceCardView }[],
  limit: number,
): CreatorSummary[] {
  const byCreator = new Map<string, ServiceCardView[]>();
  for (const { card } of rows) {
    const list = byCreator.get(card.creatorId) ?? [];
    list.push(card);
    byCreator.set(card.creatorId, list);
  }

  const detailById = new Map(demoCreators.map((creator) => [creator.id, creator]));

  return Array.from(byCreator.entries())
    .map(([creatorId, services]) => {
      const first = services[0];
      const totalReviews = services.reduce((sum, s) => sum + s.reviewsCount, 0);
      const weighted = services.reduce((sum, s) => sum + s.rating * s.reviewsCount, 0);
      const demo = detailById.get(creatorId);
      return {
        id: creatorId,
        userId: first.creatorUserId,
        displayName: first.creatorName,
        avatarUrl: first.creatorAvatarUrl,
        headline: demo?.headline ?? "",
        city: demo?.city ?? null,
        skills: demo?.skills ?? [],
        rating: totalReviews ? roundRating(weighted / totalReviews) : 0,
        reviewsCount: totalReviews,
        completedOrders: demo?.completedOrders ?? 0,
        isDemo: first.isDemo,
        isVerified: true,
      } satisfies CreatorSummary;
    })
    .sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount)
    .slice(0, limit);
}

export async function getTopCreators(limit = 4): Promise<CreatorSummary[]> {
  if (!isSupabaseConfigured()) {
    return demoCreators
      .map<CreatorSummary>((creator) => ({
        id: creator.id,
        userId: creator.userId,
        displayName: creator.displayName,
        avatarUrl: creator.avatarUrl,
        headline: creator.headline,
        city: creator.city,
        skills: creator.skills,
        rating: creator.rating,
        reviewsCount: creator.reviewsCount,
        completedOrders: creator.completedOrders,
        isDemo: true,
        isVerified: true,
      }))
      .sort((a, b) => b.rating - a.rating || b.reviewsCount - a.reviewsCount)
      .slice(0, limit);
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("service_listings")
    .select("*")
    .eq("status", "published");
  const cards = ((data ?? []) as ServiceListingRow[]).map(mapServiceListing);
  return summarizeCreators(
    cards.map((card) => ({ card })),
    limit,
  );
}

export async function getTestimonials(limit = 3): Promise<ReviewView[]> {
  if (!isSupabaseConfigured()) {
    const serviceById = new Map(demoServiceDetails.map((service) => [service.id, service]));
    const all = demoServiceDetails.flatMap((service) =>
      service.reviews.map((review) => ({ ...review, serviceTitle: service.title, serviceId: service.id })),
    );
    return all
      .filter((review) => review.rating === 5 && serviceById.has(review.serviceId ?? ""))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("review_listings")
    .select("*")
    .gte("rating", 5)
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as ReviewListingRow[]).map(mapReviewRow);
}

export type HomeData = {
  categories: Category[];
  featured: ServiceCardView[];
  popular: ServiceCardView[];
  bestSellers: ServiceCardView[];
  topCreators: CreatorSummary[];
  testimonials: ReviewView[];
  stats: {
    services: number;
    creators: number;
    categories: number;
    reviews: number;
  };
};

export async function getHomeData(): Promise<HomeData> {
  if (!isSupabaseConfigured()) {
    const categories = demoCategories;
    const cards = demoServiceDetails.map(toCard);
    const testimonials = await getTestimonials(3);
    return {
      categories,
      featured: sortServices(cards.filter((c) => c.isFeatured), "popular").slice(0, 4),
      popular: sortServices(cards, "popular").filter((c) => c.isPopular).slice(0, 4),
      bestSellers: sortServices(cards.filter((c) => c.isBestSeller), "rating").slice(0, 4),
      topCreators: await getTopCreators(4),
      testimonials,
      stats: {
        services: cards.length,
        creators: demoCreators.length,
        categories: categories.length,
        reviews: demoReviewCount,
      },
    };
  }

  const supabase = await createClient();
  const [listingsRes, categories, testimonials, reviewCountRes] = await Promise.all([
    supabase.from("service_listings").select("*").eq("status", "published"),
    getCategories(),
    getTestimonials(3),
    supabase.from("review_listings").select("id", { count: "exact", head: true }),
  ]);

  const listings = (listingsRes.data ?? []) as ServiceListingRow[];
  const cards = listings.map(mapServiceListing);
  const sorted = sortServices(cards, "popular");

  return {
    categories,
    featured: sorted.filter((c) => c.isFeatured).slice(0, 4),
    popular: sorted.filter((c) => c.isPopular).slice(0, 4),
    bestSellers: sortServices(cards.filter((c) => c.isBestSeller), "rating").slice(0, 4),
    topCreators: summarizeCreators(
      cards.map((card) => ({ card })),
      4,
    ),
    testimonials,
    stats: {
      services: cards.length,
      creators: new Set(cards.map((c) => c.creatorId)).size,
      categories: categories.length,
      reviews: reviewCountRes.count ?? 0,
    },
  };
}
