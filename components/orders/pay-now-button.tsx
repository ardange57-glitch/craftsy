"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CreditCard } from "lucide-react";
import { toast } from "sonner";
import { confirmPayment, createPaymentSession } from "@/app/actions/payments";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, callback: (payload: unknown) => void) => void;
};

type RazorpayConstructor = new (options: {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  order_id: string;
  prefill?: { name?: string; email?: string };
  theme?: { color?: string };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: { ondismiss?: () => void };
}) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

function loadRazorpayCheckout(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      "script[data-razorpay-checkout]",
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.setAttribute("data-razorpay-checkout", "true");
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function PayNowButton({
  orderId,
  amountLabel,
  className,
}: {
  orderId: string;
  amountLabel: string;
  className?: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "starting" | "confirming">("idle");
  const busy = status !== "idle";

  const handlePay = async () => {
    if (busy) return;
    setStatus("starting");

    const session = await createPaymentSession(orderId);
    if (!session.ok) {
      setStatus("idle");
      toast.error(session.error);
      return;
    }

    const loaded = await loadRazorpayCheckout();
    if (!loaded || !window.Razorpay) {
      setStatus("idle");
      toast.error("Couldn't load Razorpay checkout. Check your connection and try again.");
      return;
    }

    const data = session.data;
    const razorpay = new window.Razorpay({
      key: data.keyId,
      amount: data.amountPaise,
      currency: data.currency,
      name: "Craftsy",
      description: data.description,
      order_id: data.razorpayOrderId,
      prefill: { name: data.customerName, email: data.customerEmail },
      theme: { color: "#6c4cf1" },
      handler: async (response) => {
        setStatus("confirming");
        const confirmed = await confirmPayment({
          orderId,
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        });
        if (!confirmed.ok) {
          toast.error(confirmed.error);
          setStatus("idle");
          return;
        }
        toast.success("Payment confirmed. The creator can now accept your order.");
        setStatus("idle");
        router.refresh();
      },
      modal: {
        ondismiss: () => {
          setStatus((current) => {
            if (current === "confirming") return current;
            toast.info("Payment not completed. You can pay whenever you are ready.");
            return "idle";
          });
        },
      },
    });

    razorpay.on("payment.failed", () => {
      toast.error("The payment failed. No money was taken — try another method.");
      setStatus("idle");
    });

    setStatus("idle");
    razorpay.open();
  };

  return (
    <Button
      size="lg"
      className={className ?? "h-11 rounded-full px-6"}
      disabled={busy}
      onClick={handlePay}
    >
      {status === "starting" ? (
        <>
          <Spinner data-icon="inline-start" aria-hidden />
          Opening checkout...
        </>
      ) : status === "confirming" ? (
        <>
          <Spinner data-icon="inline-start" aria-hidden />
          Verifying payment...
        </>
      ) : (
        <>
          <CreditCard data-icon="inline-start" aria-hidden />
          Pay {amountLabel} securely
        </>
      )}
    </Button>
  );
}
