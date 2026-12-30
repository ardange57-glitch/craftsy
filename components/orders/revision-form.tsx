"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";
import { requestRevision, sendOrderMessage } from "@/app/actions/orders";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

export function RequestRevisionForm({
  orderId,
  remainingRevisions,
}: {
  orderId: string;
  remainingRevisions: number;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const noneLeft = remainingRevisions <= 0;

  const handleSubmit = () => {
    if (message.trim().length < 10) {
      toast.error("Describe the changes you need (at least 10 characters).");
      return;
    }
    startTransition(async () => {
      const result = await requestRevision({ orderId, message });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setMessage("");
      toast.success("Revision requested. The creator has been notified.");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="revision-message" className="text-sm font-medium">
          What should the creator change?
        </label>
        <Textarea
          id="revision-message"
          rows={4}
          maxLength={1000}
          value={message}
          disabled={noneLeft || isPending}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Be specific: timestamps, colours, text, pacing — anything that helps the creator nail it."
        />
        <p className="text-xs text-muted-foreground">
          {noneLeft
            ? "All revisions in this package have been used. You can approve the delivery or message the creator to agree on extras."
            : `${remainingRevisions} revision${remainingRevisions === 1 ? "" : "s"} remaining in this package.`}
        </p>
      </div>
      <div>
        <Button
          type="button"
          size="lg"
          variant="outline"
          className="h-10 rounded-full px-5"
          disabled={noneLeft || isPending}
          onClick={handleSubmit}
        >
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Requesting...
            </>
          ) : (
            <>
              <RefreshCw data-icon="inline-start" aria-hidden />
              Request revision
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

export function OrderMessageForm({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!body.trim()) return;
    startTransition(async () => {
      const result = await sendOrderMessage({ orderId, body });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setBody("");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="order-message" className="sr-only">
        Message about this order
      </label>
      <Textarea
        id="order-message"
        rows={2}
        maxLength={1000}
        value={body}
        disabled={isPending}
        onChange={(event) => setBody(event.target.value)}
        placeholder="Write a message about this order..."
      />
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          className="h-9"
          disabled={isPending || !body.trim()}
          onClick={handleSubmit}
        >
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Sending...
            </>
          ) : (
            <>
              <Send data-icon="inline-start" aria-hidden />
              Send message
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
