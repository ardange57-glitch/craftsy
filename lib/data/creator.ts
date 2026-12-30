import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  PackageTier,
  PackageView,
  PortfolioItem,
  ServiceManageView,
  ServiceStatus,
} from "@/lib/types";

type ServiceRow = {
  id: string;
  title: string;
  status: ServiceStatus;
  category_id: string;
  thumbnail_url: string | null;
  description: string;
  tags: string[] | null;
  gallery_urls: string[] | null;
  created_at: string;
};

type PackageRow = {
  id: string;
  service_id: string;
  tier: PackageTier;
  name: string;
  description: string;
  price_inr: number;
  delivery_days: number;
  revisions: number;
  features: string[] | null;
};

type CategoryRow = { id: string; name: string };

export async function getCreatorCategories(supabase: SupabaseClient) {
  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, icon")
    .order("sort_order", { ascending: true });
  return (data ?? []) as { id: string; name: string; slug: string; icon: string }[];
}

function mapPackage(row: PackageRow): PackageView {
  return {
    id: row.id,
    tier: row.tier,
    name: row.name,
    description: row.description,
    priceInr: row.price_inr,
    deliveryDays: row.delivery_days,
    revisions: row.revisions,
    features: row.features ?? [],
  };
}

const tierOrder: Record<PackageTier, number> = { basic: 0, standard: 1, premium: 2 };

async function hydrateServices(
  supabase: SupabaseClient,
  services: ServiceRow[],
  creatorId: string,
): Promise<ServiceManageView[]> {
  if (services.length === 0) return [];
  const serviceIds = services.map((s) => s.id);

  const [packagesRes, categoriesRes, ordersRes] = await Promise.all([
    supabase
      .from("service_packages")
      .select("id, service_id, tier, name, description, price_inr, delivery_days, revisions, features")
      .in("service_id", serviceIds),
    supabase.from("categories").select("id, name"),
    supabase.from("orders").select("service_id").eq("creator_id", creatorId),
  ]);

  const packagesByService = new Map<string, PackageView[]>();
  for (const row of (packagesRes.data ?? []) as PackageRow[]) {
    const list = packagesByService.get(row.service_id) ?? [];
    list.push(mapPackage(row));
    packagesByService.set(row.service_id, list);
  }
  for (const list of packagesByService.values()) {
    list.sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier]);
  }

  const categoryName = new Map(
    ((categoriesRes.data ?? []) as CategoryRow[]).map((c) => [c.id, c.name]),
  );

  const orderCounts = new Map<string, number>();
  for (const row of (ordersRes.data ?? []) as { service_id: string }[]) {
    orderCounts.set(row.service_id, (orderCounts.get(row.service_id) ?? 0) + 1);
  }

  return services.map((service) => {
    const packages = packagesByService.get(service.id) ?? [];
    return {
      id: service.id,
      title: service.title,
      status: service.status,
      categoryId: service.category_id,
      categoryName: categoryName.get(service.category_id) ?? "Uncategorised",
      thumbnailUrl: service.thumbnail_url,
      description: service.description,
      tags: service.tags ?? [],
      galleryUrls: service.gallery_urls ?? [],
      startingPrice: packages.length
        ? Math.min(...packages.map((p) => p.priceInr))
        : 0,
      packages,
      ordersCount: orderCounts.get(service.id) ?? 0,
      createdAt: service.created_at,
    };
  });
}

export async function listCreatorServicesForManage(
  supabase: SupabaseClient,
  creatorId: string,
): Promise<ServiceManageView[]> {
  const { data } = await supabase
    .from("services")
    .select("id, title, status, category_id, thumbnail_url, description, tags, gallery_urls, created_at")
    .eq("creator_id", creatorId)
    .order("created_at", { ascending: false });

  return hydrateServices(supabase, (data ?? []) as ServiceRow[], creatorId);
}

export async function getCreatorServiceForEdit(
  supabase: SupabaseClient,
  creatorId: string,
  serviceId: string,
): Promise<ServiceManageView | null> {
  const { data } = await supabase
    .from("services")
    .select("id, title, status, category_id, thumbnail_url, description, tags, gallery_urls, created_at")
    .eq("id", serviceId)
    .eq("creator_id", creatorId)
    .maybeSingle();

  if (!data) return null;
  const [hydrated] = await hydrateServices(supabase, [data as ServiceRow], creatorId);
  return hydrated ?? null;
}

export async function listCreatorPortfolio(
  supabase: SupabaseClient,
  creatorId: string,
): Promise<PortfolioItem[]> {
  const { data } = await supabase
    .from("portfolios")
    .select("id, title, description, media_url, media_type, created_at")
    .eq("creator_id", creatorId)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    description: (row.description as string | null) ?? null,
    mediaUrl: row.media_url as string,
    mediaType: (row.media_type as "image" | "video") ?? "image",
    createdAt: row.created_at as string,
  }));
}
