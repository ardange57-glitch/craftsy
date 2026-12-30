"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Send, Star } from "lucide-react";
import { toast } from "sonner";
import { submitReview } from "@/app/actions/orders";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function ReviewForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (rating < 1) {
      toast.error("Choose a star rating first.");
      return;
    }
    if (comment.trim().length < 10) {
      toast.error("Write at least 10 characters so your review is useful.");
      return;
    }
    startTransition(async () => {
      const result = await submitReview({ orderId, rating, comment });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Thanks! Your review is now live.");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Your rating</legend>
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setRating(value)}
              aria-label={`Rate ${value} out of 5`}
              aria-pressed={rating === value}
              className="rounded-md p-1 outline-none transition hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Star
                className={cn(
                  "size-7",
                  value <= rating
                    ? "fill-warning text-warning"
                    : "fill-transparent text-border",
                )}
                aria-hidden
              />
            </button>
          ))}
          <span className="ml-2 text-sm font-semibold text-muted-foreground">
            {rating > 0 ? `${rating}/5` : "Tap to rate"}
          </span>
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="review-comment" className="text-sm font-medium">
          Your review
        </label>
        <Textarea
          id="review-comment"
          rows={4}
          maxLength={1000}
          value={comment}
          disabled={isPending}
          onChange={(event) => setComment(event.target.value)}
          placeholder="How was the communication, quality and delivery time?"
        />
      </div>

      <div>
        <Button
          type="button"
          size="lg"
          className="h-10 rounded-full px-5"
          disabled={isPending}
          onClick={handleSubmit}
        >
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Publishing...
            </>
          ) : (
            <>
              <Send data-icon="inline-start" aria-hidden />
              Publish review
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
