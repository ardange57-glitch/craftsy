"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, CircleCheck, CircleX, Play } from "lucide-react";
import { toast } from "sonner";
import {
  acceptOrder,
  cancelOrder,
  completeOrder,
  startOrder,
} from "@/app/actions/orders";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

function useSimpleAction() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<{ ok: true } | { ok: false; error: string }>, success: string) => {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(success);
      router.refresh();
    });
  };

  return { isPending, run };
}

export function AcceptOrderButton({ orderId }: { orderId: string }) {
  const { isPending, run } = useSimpleAction();

  return (
    <Button
      size="lg"
      className="h-10 rounded-full px-5"
      disabled={isPending}
      onClick={() => run(() => acceptOrder(orderId), "Order accepted")}
    >
      {isPending ? (
        <>
          <Spinner data-icon="inline-start" aria-hidden />
          Accepting...
        </>
      ) : (
        <>
          <Check data-icon="inline-start" aria-hidden />
          Accept order
        </>
      )}
    </Button>
  );
}

export function StartOrderButton({ orderId }: { orderId: string }) {
  const { isPending, run } = useSimpleAction();

  return (
    <Button
      size="lg"
      className="h-10 rounded-full px-5"
      disabled={isPending}
      onClick={() => run(() => startOrder(orderId), "Work started")}
    >
      {isPending ? (
        <>
          <Spinner data-icon="inline-start" aria-hidden />
          Starting...
        </>
      ) : (
        <>
          <Play data-icon="inline-start" aria-hidden />
          Start working
        </>
      )}
    </Button>
  );
}

export function ApproveOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await completeOrder(orderId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success("Order completed. Thanks for choosing Craftsy!");
      router.refresh();
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button size="lg" className="h-10 rounded-full px-5">
          <CircleCheck data-icon="inline-start" aria-hidden />
          Approve &amp; complete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Approve this delivery?</AlertDialogTitle>
          <AlertDialogDescription>
            Completing the order releases the payment to the creator and closes the
            project. You won&apos;t be able to request revisions afterwards.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Not yet</AlertDialogCancel>
          <AlertDialogAction
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              handleConfirm();
            }}
          >
            {isPending ? "Completing..." : "Yes, complete order"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function CancelOrderButton({
  orderId,
  actor,
  paid = false,
}: {
  orderId: string;
  actor: "customer" | "creator";
  paid?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleConfirm = () => {
    startTransition(async () => {
      const result = await cancelOrder({ orderId, reason });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success(paid ? "Order cancelled and refund initiated" : "Order cancelled");
      router.refresh();
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="lg" className="h-10 rounded-full px-5">
          <CircleX data-icon="inline-start" aria-hidden />
          Cancel order
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {actor === "customer" ? "Cancel this order?" : "Decline this order?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {paid
              ? "This order has been paid. Cancelling will trigger a full refund to the customer's original payment method through Razorpay."
              : "No payment has been made yet, so nothing will be charged. This can't be undone."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col gap-2">
          <label htmlFor="cancel-reason" className="text-sm font-medium">
            Reason (optional)
          </label>
          <Textarea
            id="cancel-reason"
            rows={3}
            maxLength={300}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Let the other person know why you are cancelling."
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep order</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              handleConfirm();
            }}
          >
            {isPending ? "Cancelling..." : paid ? "Cancel & refund" : "Cancel order"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
