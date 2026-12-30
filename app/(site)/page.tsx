import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  CreditCard,
  Info,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { CategoryTile } from "@/components/category-tile";
import { CreatorCard } from "@/components/creator-card";
import { MediaPreview } from "@/components/media-preview";
import { RatingStars } from "@/components/rating-stars";
import { SectionHeading } from "@/components/section-heading";
import { ServiceCard } from "@/components/service-card";
import { UserAvatar } from "@/components/user-avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getHomeData } from "@/lib/data/catalog";
import { DEMO_NOTICE } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/env";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: {
    absolute: "Craftsy — Your Vision. Our Creators.",
  },
  description:
    "Hire verified video editors, graphic designers, thumbnail artists and photo retouchers across India. Transparent INR pricing, three packages per service and secure Razorpay payments.",
  alternates: { canonical: "/" },
};

const STEPS = [
  {
    icon: Search,
    title: "Find the right service",
    copy: "Browse by category or search for exactly what you need. Every service shows three clear packages with prices, timelines and revision counts up front.",
  },
  {
    icon: CreditCard,
    title: "Share your brief and pay securely",
    copy: "Pick a package, upload your footage or brief, and check out with Razorpay. Your payment is confirmed by signature and webhook verification.",
  },
  {
    icon: CircleCheck,
    title: "Review, revise, receive",
    copy: "Download the delivered files, request your included revisions if something is off, and approve the order when you are happy.",
  },
];

export default async function HomePage() {
  const data = await getHomeData();
  const configured = isSupabaseConfigured();
  const heroServices = data.featured.slice(0, 4);
  const popular = data.popular.length > 0 ? data.popular : data.featured;

  return (
    <>
      {!configured ? (
        <div className="shell pt-4">
          <Alert className="border-primary/20 bg-accent/60">
            <Info aria-hidden />
            <AlertTitle>Preview mode</AlertTitle>
            <AlertDescription>{DEMO_NOTICE}</AlertDescription>
          </Alert>
        </div>
      ) : null}

      {/* Hero */}
      <section className="relative">
        <div className="shell grid items-center gap-12 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-20">
          <div className="flex flex-col gap-6">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/20 bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <Sparkles className="size-3.5" aria-hidden />
              India&apos;s creative services marketplace
            </span>

            <h1 className="font-heading text-4xl font-extrabold leading-[1.06] sm:text-5xl lg:text-6xl">
              Bring your{" "}
              <span className="text-gradient-brand">creative ideas</span> to life.
            </h1>

            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Your Vision. Our Creators. Find verified video editors, designers and
              thumbnail artists for your next project — with transparent INR pricing and
              secure payments.
            </p>

            <form
              action="/services"
              role="search"
              className="flex w-full max-w-xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-card sm:flex-row sm:items-center"
            >
              <label htmlFor="hero-search" className="sr-only">
                Search creative services
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <input
                  id="hero-search"
                  name="q"
                  type="search"
                  maxLength={80}
                  placeholder="Try 'reel editing' or 'YouTube thumbnail'"
                  className="h-11 w-full rounded-xl border-0 bg-transparent pl-10 pr-3 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-0"
                />
              </div>
              <Button type="submit" size="lg" className="h-11 rounded-xl px-5 text-sm">
                Search services
              </Button>
            </form>

            <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <li className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-success" aria-hidden />
                Secure Razorpay payments
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Wallet className="size-4 text-primary" aria-hidden />
                Transparent INR pricing
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Star className="size-4 fill-warning text-warning" aria-hidden />
                {data.stats.reviews} verified reviews
              </li>
            </ul>

            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-11 rounded-full px-6">
                <Link href="/services">
                  Explore services
                  <ArrowRight data-icon="inline-end" aria-hidden />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-11 rounded-full px-6">
                <Link href="/become-a-creator">Become a creator</Link>
              </Button>
            </div>
          </div>

          {heroServices.length > 0 ? (
            <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
              <div className="rounded-[2rem] border border-border bg-accent/70 p-4 sm:p-6">
                <div className="mb-4 flex items-center justify-between px-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-foreground">
                    Featured this week
                  </p>
                  <span className="text-xs font-medium text-muted-foreground">
                    {data.stats.services} services live
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 pb-6 sm:gap-4">
                  {heroServices.map((service, index) => (
                    <Link
                      key={service.id}
                      href={`/services/${service.id}`}
                      className={cn(
                        "group relative overflow-hidden rounded-2xl border border-border bg-card shadow-card outline-none transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50",
                        index % 2 === 1 && "sm:translate-y-6",
                      )}
                    >
                      <MediaPreview
                        src={service.thumbnailUrl}
                        alt={service.title}
                        className="aspect-[4/5] w-full"
                        sizes="(min-width: 1024px) 20vw, 45vw"
                        imageClassName="transition duration-500 group-hover:scale-[1.05]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 via-ink/45 to-transparent p-3">
                        <p className="line-clamp-2 text-xs font-semibold leading-snug text-ink-foreground sm:text-sm">
                          {service.title}
                        </p>
                        <p className="mt-1 text-xs font-bold text-ink-foreground/90">
                          From {formatINR(service.startingPrice)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="scroll-mt-24 py-14 sm:py-16">
        <div className="shell flex flex-col gap-8">
          <SectionHeading
            eyebrow="Categories"
            title="Browse services by category"
            description="Seven focused categories covering everything a modern brand or creator needs to publish."
            actionHref="/services"
            actionLabel="View all services"
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.categories.map((category) => (
              <CategoryTile key={category.id} category={category} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured services */}
      <section className="py-4 sm:py-6">
        <div className="shell flex flex-col gap-8">
          <SectionHeading
            eyebrow="Handpicked"
            title="Featured services"
            description="Standout packages our team recommends for quality, communication and on-time delivery."
            actionHref="/services"
            actionLabel="Explore all"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.featured.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        </div>
      </section>

      {/* Popular services */}
      <section className="py-14 sm:py-16">
        <div className="shell flex flex-col gap-8">
          <SectionHeading
            eyebrow="Trending"
            title="Popular services right now"
            description="What customers are ordering this month across video editing, design and thumbnails."
            actionHref="/services?sort=popular"
            actionLabel="See what's popular"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        </div>
      </section>

      {/* Featured creators */}
      <section className="bg-surface-soft py-14 sm:py-18">
        <div className="shell flex flex-col gap-8">
          <SectionHeading
            eyebrow="Creators"
            title="Meet our featured creators"
            description="Independent editors, designers and retouchers with proven track records on Craftsy."
            actionHref="/creators"
            actionLabel="View all creators"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.topCreators.map((creator) => (
              <CreatorCard key={creator.id} creator={creator} />
            ))}
          </div>
        </div>
      </section>

      {/* Best-selling services */}
      <section className="py-14 sm:py-18">
        <div className="shell flex flex-col gap-8">
          <SectionHeading
            eyebrow="Best sellers"
            title="Best-selling services"
            description="Customer favourites that consistently earn five-star reviews."
            actionHref="/services?sort=rating"
            actionLabel="Browse top rated"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {data.bestSellers.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24 pb-14 sm:pb-18">
        <div className="shell">
          <div className="rounded-3xl border border-border bg-surface-soft p-6 sm:p-10">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                How Craftsy works
              </p>
              <h2 className="font-heading text-2xl font-extrabold sm:text-3xl">
                From brief to final files in three steps
              </h2>
              <p className="text-pretty text-muted-foreground">
                No phone calls or awkward negotiations. Everything happens in your order
                page, from requirements to revisions.
              </p>
            </div>

            <ol className="mt-10 grid gap-5 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <step.icon className="size-5" aria-hidden />
                    </span>
                    <span
                      className="font-mono text-sm font-semibold text-muted-foreground"
                      aria-hidden
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <h3 className="font-heading text-lg font-bold">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{step.copy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {data.testimonials.length > 0 ? (
        <section className="pb-14 sm:pb-18">
          <div className="shell flex flex-col gap-8">
            <SectionHeading
              eyebrow="Testimonials"
              title="Loved by customers across India"
              description="Real reviews from completed Craftsy orders."
            />
            <div className="grid gap-5 md:grid-cols-3">
              {data.testimonials.map((review) => (
                <figure
                  key={review.id}
                  className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-card"
                >
                  <RatingStars rating={review.rating} />
                  <blockquote className="flex-1 text-pretty text-sm leading-relaxed text-foreground">
                    “{review.comment}”
                  </blockquote>
                  <figcaption className="flex items-center gap-3 border-t border-border pt-4">
                    <UserAvatar name={review.customerName} src={review.customerAvatarUrl} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{review.customerName}</p>
                      {review.serviceTitle ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {review.serviceTitle}
                        </p>
                      ) : null}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Creator CTA */}
      <section className="pb-16 sm:pb-20">
        <div className="shell">
          <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-10 text-ink-foreground sm:px-12 sm:py-14">
            <div className="flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex max-w-2xl flex-col gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-foreground/80">
                  For creators
                </p>
                <h2 className="font-heading text-2xl font-extrabold text-ink-foreground sm:text-3xl">
                  Turn your creative skills into steady income.
                </h2>
                <p className="text-pretty text-ink-foreground/75">
                  Publish three-tier packages, set your own prices and get paid securely into
                  your account. You keep 85% of every completed order.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-11 rounded-full px-6">
                  <Link href="/become-a-creator">
                    Start selling on Craftsy
                    <ArrowRight data-icon="inline-end" aria-hidden />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
