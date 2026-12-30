import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Info,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { CheckoutForm } from "@/components/forms/checkout-form";
import { MediaPreview } from "@/components/media-preview";
import { UserAvatar } from "@/components/user-avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { TIER_META } from "@/lib/constants";
import { getServiceDetail } from "@/lib/data/catalog";
import { isSupabaseConfigured } from "@/lib/env";
import {
  formatDeliveryDays,
  formatINR,
  formatRevisions,
} from "@/lib/format";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ serviceId: string }>;
  searchParams: Promise<{ package?: string }>;
}) {
  const { serviceId } = await params;
  const { package: packageParam } = await searchParams;
  const viewer = await requireUser(
    `/checkout/${serviceId}${packageParam ? `?package=${encodeURIComponent(packageParam)}` : ""}`,
  );

  const service = await getServiceDetail(serviceId);
  if (!service) notFound();

  const pkg =
    service.packages.find((item) => item.id === packageParam) ??
    service.packages[0];
  if (!pkg) notFound();

  const uploadsEnabled = isSupabaseConfigured();

  if (service.creatorUserId === viewer.user.id) {
    return (
      <div className="shell py-10">
        <Alert className="border-warning/30 bg-warning/5">
          <Info aria-hidden />
          <AlertTitle>This is your own service</AlertTitle>
          <AlertDescription>
            You can&apos;t order your own service.{" "}
            <Link href={`/services/${service.id}`} className="font-semibold underline">
              Back to the service page
            </Link>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="shell py-8 sm:py-10">
      <Link
        href={`/services/${service.id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to {service.title}
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Checkout
            </p>
            <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">
              Share your brief and place the order
            </h1>
            <p className="max-w-2xl text-pretty text-muted-foreground">
              The creator sees your requirements and files as soon as the order is placed.
              You&apos;ll pay securely on the next screen.
            </p>
          </div>

          <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
            <CheckoutForm
              serviceId={service.id}
              packageId={pkg.id}
              userId={viewer.user.id}
              uploadsEnabled={uploadsEnabled}
            />
          </section>
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-heading text-lg font-bold">Order summary</h2>

            <div className="flex gap-3">
              <MediaPreview
                src={service.thumbnailUrl}
                alt={service.title}
                className="aspect-[4/3] w-24 shrink-0 rounded-xl border border-border"
                sizes="96px"
              />
              <div className="flex min-w-0 flex-col gap-1">
                <Link
                  href={`/services/${service.id}`}
                  className="line-clamp-2 text-sm font-semibold hover:underline"
                >
                  {service.title}
                </Link>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <UserAvatar
                    name={service.creatorName}
                    src={service.creatorAvatarUrl}
                    className="size-5 text-[9px]"
                  />
                  {service.creatorName}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-xl bg-surface-soft p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{pkg.name}</span>
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {TIER_META[pkg.tier].label}
                </span>
              </div>
              <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" aria-hidden />
                  {formatDeliveryDays(pkg.deliveryDays)} delivery
                </span>
                <span className="inline-flex items-center gap-1">
                  <RefreshCw className="size-3.5" aria-hidden />
                  {formatRevisions(pkg.revisions)}
                </span>
              </span>
              {pkg.features.length > 0 ? (
                <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-xs text-muted-foreground">
                  {pkg.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm font-medium text-muted-foreground">Total</span>
              <span className="font-heading text-xl font-extrabold">
                {formatINR(pkg.priceInr)}
              </span>
            </div>

            <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
              Payment is collected via Razorpay and verified on Craftsy&apos;s server before
              the creator can accept your order.
            </p>

            <Button asChild variant="ghost" size="sm" className="w-full">
              <Link href={`/services/${service.id}`}>
                <UserRound data-icon="inline-start" aria-hidden />
                Change package
              </Link>
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
