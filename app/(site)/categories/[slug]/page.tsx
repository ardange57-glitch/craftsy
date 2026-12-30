import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, PackageSearch } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { EmptyState } from "@/components/empty-state";
import { ServiceCard } from "@/components/service-card";
import { Button } from "@/components/ui/button";
import { getCategories, listServices } from "@/lib/data/catalog";
import { pluralize } from "@/lib/format";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const category = categories.find((item) => item.slug === slug);
  if (!category) return { title: "Category not found" };

  return {
    title: `${category.name} Services`,
    description: category.description,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default async function CategoryPage({ params }: { params: Params }) {
  const { slug } = await params;
  const categories = await getCategories();
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();

  const services = await listServices({ category: category.slug, sort: "popular" });

  return (
    <>
      <section className="border-b border-border bg-surface-soft">
        <div className="shell flex flex-col gap-5 py-10 sm:py-12">
          <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
            <span className="mx-2" aria-hidden>
              /
            </span>
            <Link href="/services" className="hover:text-foreground">
              Services
            </Link>
            <span className="mx-2" aria-hidden>
              /
            </span>
            <span className="text-foreground" aria-current="page">
              {category.name}
            </span>
          </nav>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <CategoryIcon name={category.icon} className="size-7" />
              </span>
              <div className="flex flex-col gap-1.5">
                <h1 className="font-heading text-3xl font-extrabold sm:text-4xl">
                  {category.name}
                </h1>
                <p className="max-w-2xl text-pretty text-muted-foreground">
                  {category.description}
                </p>
                <p className="text-sm font-medium text-muted-foreground">
                  {pluralize(category.serviceCount, "service")} available
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="h-10 rounded-full">
              <Link href="/services">
                All services
                <ArrowRight data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="shell py-8 sm:py-10">
        {services.length === 0 ? (
          <EmptyState
            icon={<PackageSearch aria-hidden />}
            title="No services in this category yet"
            description="Creators are onboarding every week. Explore other categories in the meantime."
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
