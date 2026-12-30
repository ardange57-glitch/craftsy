import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ServiceRowActions } from "@/components/creator/service-row-actions";
import {
  ServiceForm,
  type ServiceFormInitial,
} from "@/components/forms/service-form";
import { CreatorShell } from "@/components/shells/creator-shell";
import { Button } from "@/components/ui/button";
import { requireCreator } from "@/lib/auth";
import { getCreatorCategories, getCreatorServiceForEdit } from "@/lib/data/creator";
import { isSupabaseConfigured } from "@/lib/env";
import type { PackageTier, PackageView } from "@/lib/types";
import type { ServiceInput } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Edit service",
  robots: { index: false },
};

type PackageFormValue = ServiceInput["packages"]["basic"];

function toPackageFormValue(tier: PackageTier, pkg: PackageView | undefined): PackageFormValue {
  if (!pkg) {
    return {
      name: tier.charAt(0).toUpperCase() + tier.slice(1),
      description: "",
      priceInr: 499,
      deliveryDays: 3,
      revisions: 1,
      features: [],
    };
  }
  return {
    name: pkg.name,
    description: pkg.description,
    priceInr: pkg.priceInr,
    deliveryDays: pkg.deliveryDays,
    revisions: pkg.revisions,
    features: pkg.features,
  };
}

export default async function EditServicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const viewer = await requireCreator();

  const [service, categories] = await Promise.all([
    getCreatorServiceForEdit(viewer.supabase, viewer.creator.id, id),
    getCreatorCategories(viewer.supabase),
  ]);

  if (!service) notFound();

  const packageFor = (tier: PackageTier) =>
    service.packages.find((pkg) => pkg.tier === tier);

  const initial: ServiceFormInitial = {
    id: service.id,
    title: service.title,
    categoryId: service.categoryId,
    description: service.description,
    tags: service.tags,
    thumbnailUrl: service.thumbnailUrl ?? "",
    galleryUrls: service.galleryUrls,
    packages: {
      basic: toPackageFormValue("basic", packageFor("basic")),
      standard: toPackageFormValue("standard", packageFor("standard")),
      premium: toPackageFormValue("premium", packageFor("premium")),
    },
  };

  const approved = viewer.creator.status === "approved";

  return (
    <CreatorShell
      title="Edit service"
      description="Update your packages, description and media. Changes apply to new orders immediately."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {service.status === "published" ? (
            <Button asChild variant="outline" className="h-10 rounded-full px-4">
              <Link href={`/services/${service.id}`} target="_blank">
                View live
                <ExternalLink data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
          ) : null}
          <ServiceRowActions
            serviceId={service.id}
            status={service.status}
            approved={approved}
            redirectAfterDelete
          />
        </div>
      }
    >
      <ServiceForm
        categories={categories}
        initial={initial}
        userId={viewer.user.id}
        uploadsEnabled={isSupabaseConfigured()}
      />
    </CreatorShell>
  );
}
