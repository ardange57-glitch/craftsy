import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  ChevronRight,
  Clock,
  MapPin,
  MessageSquare,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { EmptyState } from "@/components/empty-state";
import { RatingInline, RatingStars } from "@/components/rating-stars";
import { ServiceGallery } from "@/components/service-gallery";
import { ServicePurchasePanel } from "@/components/service-purchase-panel";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getServiceDetail } from "@/lib/data/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import {
  formatDate,
  formatDeliveryDays,
  pluralize,
} from "@/lib/format";

type Params = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id } = await params;
  const service = await getServiceDetail(id);
  if (!service) return { title: "Service not found" };

  const description = service.description.replace(/\s+/g, " ").slice(0, 155);
  return {
    title: service.title,
    description,
    alternates: { canonical: `/services/${service.id}` },
    openGraph: {
      title: service.title,
      description,
      images: service.thumbnailUrl ? [service.thumbnailUrl] : undefined,
    },
  };
}

export default async function ServiceDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  const service = await getServiceDetail(id);
  if (!service) notFound();

  const orderingEnabled = isSupabaseConfigured();
  const gallery = (
    service.galleryUrls.length > 0
      ? service.galleryUrls
      : service.thumbnailUrl
        ? [service.thumbnailUrl]
        : []
  ).filter(Boolean);
  const paragraphs = service.description
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="shell py-6 sm:py-8">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <Link
          href={`/categories/${service.categorySlug}`}
          className="hover:text-foreground"
        >
          {service.categoryName}
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <span className="truncate text-foreground" aria-current="page">
          {service.title}
        </span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/categories/${service.categorySlug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground outline-none hover:bg-accent/80 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <CategoryIcon name={service.categoryIcon} className="size-3.5" />
                {service.categoryName}
              </Link>
              {service.isBestSeller ? (
                <Badge className="bg-ink text-ink-foreground">Best seller</Badge>
              ) : null}
              {service.isPopular ? <Badge variant="secondary">Popular</Badge> : null}
            </div>

            <h1 className="font-heading text-2xl font-extrabold sm:text-3xl lg:text-4xl">
              {service.title}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <UserAvatar
                  name={service.creatorName}
                  src={service.creatorAvatarUrl}
                  className="size-7"
                />
                <span>
                  By{" "}
                  <Link
                    href={`/creators/${service.creatorId}`}
                    className="font-semibold text-foreground hover:underline"
                  >
                    {service.creatorName}
                  </Link>
                </span>
              </span>
              <RatingInline rating={service.rating} count={service.reviewsCount} />
              <span className="inline-flex items-center gap-1">
                <Clock className="size-4" aria-hidden />
                {formatDeliveryDays(service.deliveryDays)} delivery
              </span>
            </div>
          </div>

          <ServiceGallery images={gallery} title={service.title} />

          <div className="lg:hidden">
            <ServicePurchasePanel
              serviceId={service.id}
              packages={service.packages}
              orderingEnabled={orderingEnabled}
            />
          </div>

          <section aria-labelledby="about-heading" className="flex flex-col gap-3">
            <h2 id="about-heading" className="font-heading text-xl font-bold">
              About this service
            </h2>
            {paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className="leading-relaxed text-muted-foreground">
                {paragraph}
              </p>
            ))}
            {service.tags.length > 0 ? (
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {service.tags.map((tag) => (
                  <li key={tag}>
                    <Badge variant="outline" className="font-medium text-muted-foreground">
                      {tag}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <section
            aria-labelledby="creator-heading"
            className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-start"
          >
            <UserAvatar
              name={service.creator.displayName}
              src={service.creator.avatarUrl}
              className="size-16"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                About the creator
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h2 id="creator-heading" className="font-heading text-lg font-bold">
                  {service.creator.displayName}
                </h2>
                {service.creator.isVerified ? (
                  <BadgeCheck className="size-4 text-primary" aria-label="Verified creator" />
                ) : null}
                {service.creator.city ? (
                  <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-3.5" aria-hidden />
                    {service.creator.city}
                  </span>
                ) : null}
              </div>
              <p className="text-sm text-muted-foreground">{service.creator.headline}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <RatingInline
                  rating={service.creator.rating}
                  count={service.creator.reviewsCount}
                />
                {service.creator.completedOrders > 0 ? (
                  <span>
                    {pluralize(service.creator.completedOrders, "order")} completed
                  </span>
                ) : null}
              </div>
              <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                {service.creator.bio}
              </p>
              {service.creator.skills.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5">
                  {service.creator.skills.slice(0, 5).map((skill) => (
                    <li key={skill}>
                      <Badge variant="secondary" className="font-medium">
                        {skill}
                      </Badge>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="pt-1">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/creators/${service.creatorId}`}>
                    View profile &amp; portfolio
                  </Link>
                </Button>
              </div>
            </div>
          </section>

          <section aria-labelledby="reviews-heading" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="reviews-heading" className="font-heading text-xl font-bold">
                  Reviews
                </h2>
                <p className="text-sm text-muted-foreground">
                  Verified reviews from completed Craftsy orders.
                </p>
              </div>
              {service.reviews.length > 0 ? (
                <div className="flex items-center gap-2">
                  <RatingStars rating={service.rating} size="md" />
                  <span className="font-heading text-lg font-extrabold">
                    {service.rating.toFixed(1)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    ({service.reviewsCount})
                  </span>
                </div>
              ) : null}
            </div>

            {service.reviews.length === 0 ? (
              <EmptyState
                icon={<MessageSquare aria-hidden />}
                title="No reviews yet"
                description="Be the first to order this service and share how it went."
              />
            ) : (
              <ul className="flex flex-col gap-4">
                {service.reviews.map((review) => (
                  <li
                    key={review.id}
                    className="rounded-2xl border border-border bg-card p-5 shadow-card"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar
                          name={review.customerName}
                          src={review.customerAvatarUrl}
                        />
                        <div>
                          <p className="text-sm font-semibold">{review.customerName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(review.createdAt)}
                          </p>
                        </div>
                      </div>
                      <RatingStars rating={review.rating} />
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {review.comment}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <ServicePurchasePanel
              serviceId={service.id}
              packages={service.packages}
              orderingEnabled={orderingEnabled}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}
