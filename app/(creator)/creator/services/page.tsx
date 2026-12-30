import type { Metadata } from "next";
import Link from "next/link";
import { Info, Package, Plus } from "lucide-react";
import { ServiceRowActions } from "@/components/creator/service-row-actions";
import { EmptyState } from "@/components/empty-state";
import { MediaPreview } from "@/components/media-preview";
import { CreatorShell } from "@/components/shells/creator-shell";
import { ServiceStatusBadge } from "@/components/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireCreator } from "@/lib/auth";
import { listCreatorServicesForManage } from "@/lib/data/creator";
import { formatDate, formatINR } from "@/lib/format";

export const metadata: Metadata = {
  title: "My services",
  robots: { index: false },
};

export default async function CreatorServicesPage() {
  const viewer = await requireCreator();
  const services = await listCreatorServicesForManage(
    viewer.supabase,
    viewer.creator.id,
  );
  const approved = viewer.creator.status === "approved";

  return (
    <CreatorShell
      title="Services"
      description="Create three-package services, keep them updated and publish when you're ready."
      actions={
        <Button asChild className="h-10 rounded-full px-4">
          <Link href="/creator/services/new">
            <Plus data-icon="inline-start" aria-hidden />
            New service
          </Link>
        </Button>
      }
    >
      {!approved ? (
        <Alert className="border-warning/30 bg-warning/5">
          <Info aria-hidden />
          <AlertTitle>Publishing unlocks after approval</AlertTitle>
          <AlertDescription>
            You can create and edit services now — they stay as drafts until our team
            approves your creator profile.
          </AlertDescription>
        </Alert>
      ) : null}

      {services.length === 0 ? (
        <EmptyState
          icon={<Package aria-hidden />}
          title="You haven't created a service yet"
          description="Start with one focused service. Add a clear title, a strong thumbnail and three packages customers can compare."
          action={
            <Button asChild>
              <Link href="/creator/services/new">Create your first service</Link>
            </Button>
          }
        />
      ) : (
        <ul className="flex flex-col gap-4">
          {services.map((service) => (
            <li key={service.id}>
              <article className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-card sm:flex-row sm:p-5">
                <MediaPreview
                  src={service.thumbnailUrl}
                  alt={service.title}
                  className="aspect-[4/3] w-full shrink-0 rounded-xl border border-border sm:w-40"
                  sizes="(min-width: 640px) 160px, 100vw"
                />

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ServiceStatusBadge status={service.status} />
                    <span className="text-xs text-muted-foreground">
                      {service.categoryName}
                    </span>
                  </div>
                  <h2 className="font-heading text-base font-bold leading-snug">
                    <Link
                      href={`/creator/services/${service.id}/edit`}
                      className="hover:underline"
                    >
                      {service.title}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {service.packages
                      .map((pkg) => `${pkg.name} ${formatINR(pkg.priceInr)}`)
                      .join(" · ")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {service.ordersCount === 1
                      ? "1 order"
                      : `${service.ordersCount} orders`}{" "}
                    · Created {formatDate(service.createdAt)}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                  <Button asChild variant="outline" size="sm" className="h-8 rounded-full">
                    <Link href={`/creator/services/${service.id}/edit`}>Edit service</Link>
                  </Button>
                  <ServiceRowActions
                    serviceId={service.id}
                    status={service.status}
                    approved={approved}
                  />
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </CreatorShell>
  );
}
