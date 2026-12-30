import type { Metadata } from "next";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MessageSquare } from "lucide-react";
import { ReviewModerationButtons } from "@/components/admin/admin-action-buttons";
import { EmptyState } from "@/components/empty-state";
import { RatingStars } from "@/components/rating-stars";
import { AdminSetupNotice, AdminShell } from "@/components/shells/admin-shell";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth";
import { listAdminReviews } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Moderate reviews",
  robots: { index: false },
};

async function ReviewsList({ admin }: { admin: SupabaseClient }) {
  const reviews = await listAdminReviews(admin);

  if (reviews.length === 0) {
    return (
      <EmptyState
        icon={<MessageSquare aria-hidden />}
        title="No reviews yet"
        description="Reviews left by customers after completed orders will appear here."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-4">
      {reviews.map((review) => (
        <li
          key={review.id}
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold">{review.customerName}</p>
                <RatingStars rating={review.rating} />
                {review.isHidden ? <Badge variant="destructive">Hidden</Badge> : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {review.serviceTitle} · {formatDate(review.createdAt)}
              </p>
            </div>
            <ReviewModerationButtons reviewId={review.id} hidden={review.isHidden} />
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
            {review.comment}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminReviewsPage() {
  await requireAdmin();
  const admin = createAdminClient();

  return (
    <AdminShell
      title="Reviews"
      description="Hide or remove reviews that break the community guidelines. Hidden reviews drop out of public ratings immediately."
    >
      {!admin ? <AdminSetupNotice /> : <ReviewsList admin={admin} />}
    </AdminShell>
  );
}
