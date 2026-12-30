import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RatingInline } from "@/components/rating-stars";
import { UserAvatar } from "@/components/user-avatar";
import { pluralize } from "@/lib/format";
import type { CreatorSummary } from "@/lib/types";

export function CreatorCard({ creator }: { creator: CreatorSummary }) {
  return (
    <article className="h-full">
      <Link
        href={`/creators/${creator.id}`}
        className="group flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="flex items-start gap-3">
          <UserAvatar
            name={creator.displayName}
            src={creator.avatarUrl}
            className="size-14"
          />
          <div className="min-w-0 flex-1">
            <h3 className="flex items-center gap-1.5 font-heading text-base font-bold leading-snug">
              <span className="truncate">{creator.displayName}</span>
              {creator.isVerified ? (
                <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified creator" />
              ) : null}
            </h3>
            <p className="line-clamp-2 text-sm text-muted-foreground">{creator.headline}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {creator.city ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden />
              {creator.city}
            </span>
          ) : null}
          <RatingInline rating={creator.rating} count={creator.reviewsCount} className="text-xs" />
          {creator.completedOrders > 0 ? (
            <span>{pluralize(creator.completedOrders, "order")} completed</span>
          ) : null}
        </div>

        {creator.skills.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {creator.skills.slice(0, 3).map((skill) => (
              <Badge key={skill} variant="secondary" className="font-medium">
                {skill}
              </Badge>
            ))}
            {creator.skills.length > 3 ? (
              <Badge variant="outline" className="font-medium">
                +{creator.skills.length - 3}
              </Badge>
            ) : null}
          </div>
        ) : null}

        <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-primary">
          View portfolio
          <ArrowRight
            className="size-4 transition group-hover:translate-x-0.5"
            aria-hidden
          />
        </span>
      </Link>
    </article>
  );
}
