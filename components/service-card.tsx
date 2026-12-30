import Link from "next/link";
import { Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MediaPreview } from "@/components/media-preview";
import { RatingInline } from "@/components/rating-stars";
import { UserAvatar } from "@/components/user-avatar";
import { formatDeliveryDays, formatINR } from "@/lib/format";
import type { ServiceCardView } from "@/lib/types";

export function ServiceCard({ service }: { service: ServiceCardView }) {
  return (
    <article className="h-full">
      <Link
        href={`/services/${service.id}`}
        className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="relative">
          <MediaPreview
            src={service.thumbnailUrl}
            alt={service.title}
            className="aspect-[4/3] w-full"
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            imageClassName="transition duration-500 group-hover:scale-[1.04]"
          />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge
              variant="secondary"
              className="bg-background/92 text-foreground shadow-sm backdrop-blur"
            >
              {service.categoryName}
            </Badge>
            {service.isBestSeller ? (
              <Badge className="bg-ink text-ink-foreground shadow-sm">Best seller</Badge>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-3 p-4">
          <h3 className="line-clamp-2 font-heading text-base font-bold leading-snug transition group-hover:text-primary">
            {service.title}
          </h3>

          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <UserAvatar
              name={service.creatorName}
              src={service.creatorAvatarUrl}
              className="size-6 text-[10px]"
            />
            <span className="truncate">{service.creatorName}</span>
          </div>

          <div className="mt-auto flex items-end justify-between gap-3 border-t border-border/70 pt-3">
            <div className="flex flex-col gap-1">
              <RatingInline rating={service.rating} count={service.reviewsCount} />
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="size-3.5" aria-hidden />
                {formatDeliveryDays(service.deliveryDays)} delivery
              </span>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                From
              </p>
              <p className="font-heading text-lg font-extrabold leading-tight text-foreground">
                {formatINR(service.startingPrice)}
              </p>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
