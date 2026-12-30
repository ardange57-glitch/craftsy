import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CreatorStatus,
  OrderStatus,
  PaymentStatus,
  ServiceStatus,
  UserRole,
} from "@/lib/types";

type ProfileLite = { full_name: string; email: string; avatar_url: string | null };

export type AdminUserRow = {
  id: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  role: UserRole;
  isSuspended: boolean;
  isDemo: boolean;
  creatorStatus: CreatorStatus | null;
  createdAt: string;
};

export type AdminCreatorRow = {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  headline: string;
  city: string | null;
  skills: string[];
  status: CreatorStatus;
  createdAt: string;
  servicesCount: number;
  completedOrders: number;
};

export type AdminServiceRow = {
  id: string;
  title: string;
  creatorId: string;
  creatorName: string;
  categoryName: string;
  status: ServiceStatus;
  isFeatured: boolean;
  isDemo: boolean;
  startingPrice: number;
  ordersCount: number;
  createdAt: string;
};

export type AdminOrderRow = {
  id: string;
  orderNumber: string;
  customerName: string;
  creatorName: string;
  serviceTitle: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  amountInr: number;
  platformFeeInr: number;
  creatorShareInr: number;
  createdAt: string;
};

export type AdminReviewRow = {
  id: string;
  rating: number;
  comment: string;
  customerName: string;
  serviceTitle: string;
  isHidden: boolean;
  createdAt: string;
};

export type AdminOverview = {
  counts: {
    users: number;
    creators: number;
    pendingCreators: number;
    services: number;
    publishedServices: number;
    orders: number;
    paidOrders: number;
    reviews: number;
  };
  revenue: {
    gmvInr: number;
    commissionInr: number;
    creatorPayoutsInr: number;
  };
  recentOrders: AdminOrderRow[];
  pendingCreators: AdminCreatorRow[];
};

async function profileMap(admin: SupabaseClient, ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (unique.length === 0) return new Map<string, ProfileLite>();
  const { data } = await admin
    .from("profiles")
    .select("id, full_name, email, avatar_url")
    .in("id", unique);
  return new Map(
    ((data ?? []) as (ProfileLite & { id: string })[]).map((row) => [
      row.id,
      { full_name: row.full_name, email: row.email, avatar_url: row.avatar_url },
    ]),
  );
}

async function creatorProfileMap(admin: SupabaseClient, ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (unique.length === 0) return new Map<string, { user_id: string }>();
  const { data } = await admin
    .from("creator_profiles")
    .select("id, user_id")
    .in("id", unique);
  return new Map(
    ((data ?? []) as { id: string; user_id: string }[]).map((row) => [
      row.id,
      { user_id: row.user_id },
    ]),
  );
}

async function serviceTitleMap(admin: SupabaseClient, ids: string[]) {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (unique.length === 0) return new Map<string, string>();
  const { data } = await admin.from("services").select("id, title").in("id", unique);
  return new Map(((data ?? []) as { id: string; title: string }[]).map((row) => [row.id, row.title]));
}

export async function getAdminOverview(admin: SupabaseClient): Promise<AdminOverview> {
  const [usersRes, creatorsRes, pendingRes, servicesRes, publishedRes, ordersRes, paidRes, reviewsRes] =
    await Promise.all([
      admin.from("profiles").select("id", { count: "exact", head: true }),
      admin.from("creator_profiles").select("id", { count: "exact", head: true }),
      admin
        .from("creator_profiles")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      admin.from("services").select("id", { count: "exact", head: true }),
      admin.from("services").select("id", { count: "exact", head: true }).eq("status", "published"),
      admin.from("orders").select("id", { count: "exact", head: true }),
      admin
        .from("orders")
        .select("amount_inr, platform_fee_inr, creator_share_inr, status")
        .eq("payment_status", "paid"),
      admin.from("reviews").select("id", { count: "exact", head: true }),
    ]);

  const paidOrders = (paidRes.data ?? []) as {
    amount_inr: number;
    platform_fee_inr: number;
    creator_share_inr: number;
    status: OrderStatus;
  }[];
  const settled = paidOrders.filter((o) => o.status !== "cancelled");

  const [recentOrders, pendingCreators] = await Promise.all([
    listAdminOrders(admin, 6),
    listAdminCreators(admin, "pending"),
  ]);

  return {
    counts: {
      users: usersRes.count ?? 0,
      creators: creatorsRes.count ?? 0,
      pendingCreators: pendingRes.count ?? 0,
      services: servicesRes.count ?? 0,
      publishedServices: publishedRes.count ?? 0,
      orders: ordersRes.count ?? 0,
      paidOrders: paidOrders.length,
      reviews: reviewsRes.count ?? 0,
    },
    revenue: {
      gmvInr: settled.reduce((sum, o) => sum + o.amount_inr, 0),
      commissionInr: settled.reduce((sum, o) => sum + o.platform_fee_inr, 0),
      creatorPayoutsInr: settled.reduce((sum, o) => sum + o.creator_share_inr, 0),
    },
    recentOrders,
    pendingCreators,
  };
}

export async function listAdminUsers(
  admin: SupabaseClient,
  search?: string,
): Promise<AdminUserRow[]> {
  let query = admin
    .from("profiles")
    .select("id, full_name, email, avatar_url, role, is_suspended, is_demo, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const term = search?.trim();
  if (term) {
    const safe = term.replace(/[,()%\\"'`;]/g, " ").trim().slice(0, 80);
    if (safe) {
      query = query.or(`full_name.ilike.%${safe}%,email.ilike.%${safe}%`);
    }
  }

  const { data } = await query;
  const profiles = (data ?? []) as {
    id: string;
    full_name: string;
    email: string;
    avatar_url: string | null;
    role: UserRole;
    is_suspended: boolean;
    is_demo: boolean;
    created_at: string;
  }[];

  const { data: creators } = await admin
    .from("creator_profiles")
    .select("user_id, status")
    .limit(1000);
  const creatorStatus = new Map(
    ((creators ?? []) as { user_id: string; status: CreatorStatus }[]).map((row) => [
      row.user_id,
      row.status,
    ]),
  );

  return profiles.map((profile) => ({
    id: profile.id,
    fullName: profile.full_name || "Unnamed user",
    email: profile.email,
    avatarUrl: profile.avatar_url,
    role: profile.role,
    isSuspended: profile.is_suspended,
    isDemo: profile.is_demo,
    creatorStatus: creatorStatus.get(profile.id) ?? null,
    createdAt: profile.created_at,
  }));
}

export async function listAdminCreators(
  admin: SupabaseClient,
  status?: CreatorStatus,
): Promise<AdminCreatorRow[]> {
  let query = admin
    .from("creator_profiles")
    .select("id, user_id, headline, city, skills, status, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);

  const { data } = await query;
  const creators = (data ?? []) as {
    id: string;
    user_id: string;
    headline: string;
    city: string | null;
    skills: string[] | null;
    status: CreatorStatus;
    created_at: string;
  }[];

  const [profiles, servicesRes, ordersRes] = await Promise.all([
    profileMap(admin, creators.map((c) => c.user_id)),
    admin.from("services").select("creator_id"),
    admin
      .from("orders")
      .select("creator_id")
      .eq("status", "completed"),
  ]);

  const serviceCounts = new Map<string, number>();
  for (const row of (servicesRes.data ?? []) as { creator_id: string }[]) {
    serviceCounts.set(row.creator_id, (serviceCounts.get(row.creator_id) ?? 0) + 1);
  }
  const completedCounts = new Map<string, number>();
  for (const row of (ordersRes.data ?? []) as { creator_id: string }[]) {
    completedCounts.set(row.creator_id, (completedCounts.get(row.creator_id) ?? 0) + 1);
  }

  return creators.map((creator) => {
    const profile = profiles.get(creator.user_id);
    return {
      id: creator.id,
      userId: creator.user_id,
      displayName: profile?.full_name || "Unnamed creator",
      email: profile?.email ?? "",
      avatarUrl: profile?.avatar_url ?? null,
      headline: creator.headline,
      city: creator.city,
      skills: creator.skills ?? [],
      status: creator.status,
      createdAt: creator.created_at,
      servicesCount: serviceCounts.get(creator.id) ?? 0,
      completedOrders: completedCounts.get(creator.id) ?? 0,
    };
  });
}

export async function listAdminServices(admin: SupabaseClient): Promise<AdminServiceRow[]> {
  const { data } = await admin
    .from("services")
    .select("id, title, creator_id, category_id, status, is_featured, is_demo, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const services = (data ?? []) as {
    id: string;
    title: string;
    creator_id: string;
    category_id: string;
    status: ServiceStatus;
    is_featured: boolean;
    is_demo: boolean;
    created_at: string;
  }[];

  const [creators, categoriesRes, packagesRes, ordersRes] = await Promise.all([
    creatorProfileMap(admin, services.map((s) => s.creator_id)),
    admin.from("categories").select("id, name"),
    admin.from("service_packages").select("service_id, price_inr"),
    admin.from("orders").select("service_id"),
  ]);

  const profiles = await profileMap(
    admin,
    Array.from(creators.values()).map((c) => c.user_id),
  );
  const categoryNames = new Map(
    ((categoriesRes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]),
  );
  const startingPrices = new Map<string, number>();
  for (const row of (packagesRes.data ?? []) as { service_id: string; price_inr: number }[]) {
    const current = startingPrices.get(row.service_id);
    if (current === undefined || row.price_inr < current) {
      startingPrices.set(row.service_id, row.price_inr);
    }
  }
  const orderCounts = new Map<string, number>();
  for (const row of (ordersRes.data ?? []) as { service_id: string }[]) {
    orderCounts.set(row.service_id, (orderCounts.get(row.service_id) ?? 0) + 1);
  }

  return services.map((service) => {
    const creator = creators.get(service.creator_id);
    return {
      id: service.id,
      title: service.title,
      creatorId: service.creator_id,
      creatorName: (creator && profiles.get(creator.user_id)?.full_name) || "Unnamed creator",
      categoryName: categoryNames.get(service.category_id) ?? "Uncategorised",
      status: service.status,
      isFeatured: service.is_featured,
      isDemo: service.is_demo,
      startingPrice: startingPrices.get(service.id) ?? 0,
      ordersCount: orderCounts.get(service.id) ?? 0,
      createdAt: service.created_at,
    };
  });
}

export async function listAdminOrders(
  admin: SupabaseClient,
  limit = 200,
): Promise<AdminOrderRow[]> {
  const { data } = await admin
    .from("orders")
    .select(
      "id, order_number, customer_id, creator_id, service_id, status, payment_status, amount_inr, platform_fee_inr, creator_share_inr, created_at",
    )
    .order("created_at", { ascending: false })
    .limit(limit);

  const orders = (data ?? []) as {
    id: string;
    order_number: string;
    customer_id: string;
    creator_id: string;
    service_id: string;
    status: OrderStatus;
    payment_status: PaymentStatus;
    amount_inr: number;
    platform_fee_inr: number;
    creator_share_inr: number;
    created_at: string;
  }[];

  const [creators, profilesCustomers, serviceTitles] = await Promise.all([
    creatorProfileMap(admin, orders.map((o) => o.creator_id)),
    profileMap(admin, orders.map((o) => o.customer_id)),
    serviceTitleMap(admin, orders.map((o) => o.service_id)),
  ]);
  const creatorProfiles = await profileMap(
    admin,
    Array.from(creators.values()).map((c) => c.user_id),
  );

  return orders.map((order) => {
    const creator = creators.get(order.creator_id);
    return {
      id: order.id,
      orderNumber: order.order_number,
      customerName: profilesCustomers.get(order.customer_id)?.full_name || "Customer",
      creatorName: (creator && creatorProfiles.get(creator.user_id)?.full_name) || "Creator",
      serviceTitle: serviceTitles.get(order.service_id) ?? "Service",
      status: order.status,
      paymentStatus: order.payment_status,
      amountInr: order.amount_inr,
      platformFeeInr: order.platform_fee_inr,
      creatorShareInr: order.creator_share_inr,
      createdAt: order.created_at,
    };
  });
}

export async function listAdminReviews(admin: SupabaseClient): Promise<AdminReviewRow[]> {
  const { data } = await admin
    .from("reviews")
    .select("id, order_id, customer_id, service_id, rating, comment, is_hidden, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const reviews = (data ?? []) as {
    id: string;
    order_id: string;
    customer_id: string;
    service_id: string;
    rating: number;
    comment: string;
    is_hidden: boolean;
    created_at: string;
  }[];

  const [profiles, serviceTitles] = await Promise.all([
    profileMap(admin, reviews.map((r) => r.customer_id)),
    serviceTitleMap(admin, reviews.map((r) => r.service_id)),
  ]);

  return reviews.map((review) => ({
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    customerName: profiles.get(review.customer_id)?.full_name || "Customer",
    serviceTitle: serviceTitles.get(review.service_id) ?? "Service",
    isHidden: review.is_hidden,
    createdAt: review.created_at,
  }));
}
