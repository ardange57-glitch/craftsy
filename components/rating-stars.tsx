import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function RatingInline({
  rating,
  count,
  className,
}: {
  rating: number;
  count?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm", className)}>
      <Star className="size-3.5 fill-warning text-warning" aria-hidden />
      <span className="font-semibold text-foreground">
        {rating > 0 ? rating.toFixed(1) : "New"}
      </span>
      {typeof count === "number" && count > 0 ? (
        <span className="text-muted-foreground">({count})</span>
      ) : null}
      <span className="sr-only">
        {rating > 0
          ? `Rated ${rating.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ""}`
          : "No reviews yet"}
      </span>
    </span>
  );
}

export function RatingStars({
  rating,
  size = "sm",
  className,
}: {
  rating: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const filled = Math.round(rating);
  const starSize = size === "lg" ? "size-6" : size === "md" ? "size-5" : "size-4";
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      role="img"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          className={cn(
            starSize,
            index < filled
              ? "fill-warning text-warning"
              : "fill-transparent text-border",
          )}
          aria-hidden
        />
      ))}
    </span>
  );
}
