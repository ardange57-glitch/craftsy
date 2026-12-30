import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  CalendarDays,
  MapPin,
  MessageSquare,
  PlayCircle,
} from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { MediaPreview } from "@/components/media-preview";
import { RatingInline, RatingStars } from "@/components/rating-stars";
import { ServiceCard } from "@/components/service-card";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import {
  getCreatorDetail,
  listCreatorReviews,
  listCreatorServices,
} from "@/lib/data/catalog";
import { formatDate, pluralize } from "@/lib/format";

type Params = Promise<{ id: string }>;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { id } = await params;
  const creator = await getCreatorDetail(id);
  if (!creator) return { title: "Creator not found" };

  return {
    title: creator.displayName,
    description: `${creator.headline}. ${creator.bio.replace(/\s+/g, " ").slice(0, 130)}`,
    alternates: { canonical: `/creators/${creator.id}` },
  };
}

export default async function CreatorProfilePage({ params }: { params: Params }) {
  const { id } = await params;
  const creator = await getCreatorDetail(id);
  if (!creator) notFound();

  const [services, reviews] = await Promise.all([
    listCreatorServices(creator.id),
    listCreatorReviews(creator.id, 12),
  ]);

  const bioParagraphs = creator.bio
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  return (
    <div className="shell flex flex-col gap-10 py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2" aria-hidden>
          /
        </span>
        <Link href="/creators" className="hover:text-foreground">
          Creators
        </Link>
        <span className="mx-2" aria-hidden>
          /
        </span>
        <span className="text-foreground" aria-current="page">
          {creator.displayName}
        </span>
      </nav>

      <section className="grid gap-6 rounded-3xl border border-border bg-card p-6 shadow-card lg:grid-cols-[1fr_320px] sm:p-8">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <UserAvatar
              name={creator.displayName}
              src={creator.avatarUrl}
              className="size-20 text-xl"
            />
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">
                  {creator.displayName}
                </h1>
                {creator.isVerified ? (
                  <BadgeCheck className="size-5 text-primary" aria-label="Verified creator" />
                ) : null}
              </div>
              <p className="text-base font-medium text-foreground">{creator.headline}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {creator.city ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-4" aria-hidden />
                    {creator.city}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-4" aria-hidden />
                  Joined {formatDate(creator.joinedAt)}
                </span>
              </div>
            </div>
          </div>

          {bioParagraphs.length > 0 ? (
            <div className="flex flex-col gap-3">
              <h2 className="font-heading text-lg font-bold">About {creator.displayName.split(" ")[0]}</h2>
              {bioParagraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="leading-relaxed text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : null}

          {creator.skills.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h2 className="font-heading text-sm font-bold">Skills</h2>
              <ul className="flex flex-wrap gap-1.5">
                {creator.skills.map((skill) => (
                  <li key={skill}>
                    <Badge variant="secondary" className="font-medium">
                      {skill}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        <dl className="grid h-fit grid-cols-2 gap-3 rounded-2xl bg-surface-soft p-5 lg:grid-cols-1">
          <div className="flex flex-col gap-1 rounded-xl bg-card p-4 shadow-card">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Average rating
            </dt>
            <dd className="flex items-center gap-2">
              <span className="font-heading text-2xl font-extrabold">
                {creator.rating > 0 ? creator.rating.toFixed(1) : "New"}
              </span>
              <RatingStars rating={creator.rating} />
            </dd>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-card p-4 shadow-card">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Reviews
            </dt>
            <dd className="font-heading text-2xl font-extrabold">
              {creator.reviewsCount}
            </dd>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-card p-4 shadow-card">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Completed orders
            </dt>
            <dd className="font-heading text-2xl font-extrabold">
              {creator.completedOrders}
            </dd>
          </div>
          <div className="flex flex-col gap-1 rounded-xl bg-card p-4 shadow-card">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Live services
            </dt>
            <dd className="font-heading text-2xl font-extrabold">{services.length}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="services-heading" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="services-heading" className="font-heading text-2xl font-extrabold">
            Services by {creator.displayName}
          </h2>
          <p className="text-muted-foreground">
            {services.length > 0
              ? `Choose a package that fits your project — ${pluralize(services.length, "service")} available.`
              : "This creator has not published a service yet."}
          </p>
        </div>

        {services.length === 0 ? (
          <EmptyState
            icon={<PlayCircle aria-hidden />}
            title="No published services yet"
            description="Check back soon, or explore other creators on Craftsy."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="portfolio-heading" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="portfolio-heading" className="font-heading text-2xl font-extrabold">
            Portfolio
          </h2>
          <p className="text-muted-foreground">Selected work from recent projects.</p>
        </div>

        {creator.portfolio.length === 0 ? (
          <EmptyState
            icon={<PlayCircle aria-hidden />}
            title="Portfolio coming soon"
            description="This creator is uploading their latest work."
          />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {creator.portfolio.map((item) => (
              <li
                key={item.id}
                className="overflow-hidden rounded-2xl border border-border bg-card shadow-card"
              >
                <MediaPreview
                  src={item.mediaUrl}
                  alt={item.title}
                  className="aspect-[4/3] w-full"
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                />
                <div className="flex flex-col gap-1 p-4">
                  <h3 className="font-heading text-base font-bold">{item.title}</h3>
                  {item.description ? (
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="creator-reviews-heading" className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <h2 id="creator-reviews-heading" className="font-heading text-2xl font-extrabold">
            Reviews for {creator.displayName}
          </h2>
          {creator.reviewsCount > 0 ? (
            <p className="inline-flex items-center gap-2 text-muted-foreground">
              <RatingInline rating={creator.rating} count={creator.reviewsCount} />
              average across all services
            </p>
          ) : null}
        </div>

        {reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquare aria-hidden />}
            title="No reviews yet"
            description="Reviews from completed orders will appear here."
          />
        ) : (
          <ul className="grid gap-5 md:grid-cols-2">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      name={review.customerName}
                      src={review.customerAvatarUrl}
                    />
                    <div>
                      <p className="text-sm font-semibold">{review.customerName}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(review.createdAt)}
                        {review.serviceTitle ? ` · ${review.serviceTitle}` : ""}
                      </p>
                    </div>
                  </div>
                  <RatingStars rating={review.rating} />
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {review.comment}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
