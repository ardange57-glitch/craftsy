import type { Metadata } from "next";
import Link from "next/link";
import { PackageSearch, X } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ServiceCard } from "@/components/service-card";
import { ServiceFilters } from "@/components/service-filters";
import { Button } from "@/components/ui/button";
import { SERVICE_SORT_VALUES } from "@/lib/constants";
import { getCategories, listServices, type ServiceSort } from "@/lib/data/catalog";
import { pluralize } from "@/lib/format";

export const metadata: Metadata = {
  title: "Explore Creative Services",
  description:
    "Browse video editing, reels, thumbnail design, logo design, photo retouching and social media design services from verified Indian creators. Transparent INR pricing.",
  alternates: { canonical: "/services" },
};

type SearchParams = Promise<{
  q?: string;
  category?: string;
  sort?: string;
}>;

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.slice(0, 80).trim() : "";
  const rawCategory = typeof params.category === "string" ? params.category : "";
  const sort: ServiceSort = (SERVICE_SORT_VALUES as readonly string[]).includes(
    params.sort ?? "",
  )
    ? (params.sort as ServiceSort)
    : "popular";

  const categories = await getCategories();
  const category = categories.find((item) => item.slug === rawCategory)?.slug ?? "";
  const services = await listServices({
    q,
    category: category || undefined,
    sort,
  });
  const activeCategory = categories.find((item) => item.slug === category);

  return (
    <>
      <section className="border-b border-border bg-surface-soft">
        <div className="shell flex flex-col gap-3 py-10 sm:py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Marketplace
          </p>
          <h1 className="font-heading text-3xl font-extrabold sm:text-4xl">
            Explore creative services
          </h1>
          <p className="max-w-2xl text-pretty text-muted-foreground">
            Video editing, reels, thumbnails, logos, photo retouching and social media
            design — each with three clear packages and honest INR pricing.
          </p>
        </div>
      </section>

      <section className="shell flex flex-col gap-6 py-8">
        <ServiceFilters
          categories={categories}
          q={q}
          category={category}
          sort={sort}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>
            {pluralize(services.length, "service")}
            {activeCategory ? ` in ${activeCategory.name}` : ""}
            {q ? ` matching “${q}”` : ""}
          </p>
          {q || category || sort !== "popular" ? (
            <Link
              href="/services"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <X className="size-3.5" aria-hidden />
              Clear filters
            </Link>
          ) : null}
        </div>

        {services.length === 0 ? (
          <EmptyState
            icon={<PackageSearch aria-hidden />}
            title="No services match those filters"
            description="Try a different keyword or browse all categories. New services are added every week."
            action={
              <Button asChild>
                <Link href="/services">Browse all services</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
