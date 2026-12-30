"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Clock, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { TIER_META } from "@/lib/constants";
import { formatDeliveryDays, formatINR, formatRevisions } from "@/lib/format";
import type { PackageView } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ServicePurchasePanel({
  serviceId,
  packages,
  orderingEnabled,
}: {
  serviceId: string;
  packages: PackageView[];
  orderingEnabled: boolean;
}) {
  const [selectedId, setSelectedId] = useState(packages[0]?.id ?? "");
  const selected = packages.find((pkg) => pkg.id === selectedId) ?? packages[0];

  if (!selected) return null;

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-heading text-lg font-bold">Choose a package</h2>
        <span className="text-xs font-medium text-muted-foreground">
          {packages.length} options
        </span>
      </div>

      <RadioGroup
        value={selected.id}
        onValueChange={setSelectedId}
        aria-label="Service packages"
        className="flex flex-col gap-3"
      >
        {packages.map((pkg) => {
          const active = pkg.id === selected.id;
          const inputId = `package-${pkg.id}`;
          return (
            <label
              key={pkg.id}
              htmlFor={inputId}
              className={cn(
                "flex cursor-pointer flex-col gap-2 rounded-xl border p-3.5 transition",
                active
                  ? "border-primary bg-accent/60 ring-2 ring-primary/15"
                  : "border-border hover:border-primary/40",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-2">
                  <RadioGroupItem value={pkg.id} id={inputId} />
                  <span className="font-heading text-sm font-bold">{pkg.name}</span>
                </span>
                <span className="text-right">
                  <span className="block font-heading text-base font-extrabold">
                    {formatINR(pkg.priceInr)}
                  </span>
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {TIER_META[pkg.tier].label}
                  </span>
                </span>
              </div>
              <span className="pl-6 text-xs leading-relaxed text-muted-foreground">
                {pkg.description}
              </span>
              <span className="flex flex-wrap gap-x-4 gap-y-1 pl-6 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock className="size-3.5" aria-hidden />
                  {formatDeliveryDays(pkg.deliveryDays)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <RefreshCw className="size-3.5" aria-hidden />
                  {formatRevisions(pkg.revisions)}
                </span>
              </span>
            </label>
          );
        })}
      </RadioGroup>

      <div className="flex flex-col gap-2.5 rounded-xl bg-surface-soft p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">{selected.name}</p>
          <p className="font-heading text-lg font-extrabold">
            {formatINR(selected.priceInr)}
          </p>
        </div>
        <p className="text-xs text-muted-foreground">{selected.description}</p>
        {selected.features.length > 0 ? (
          <ul className="flex flex-col gap-1.5">
            {selected.features.map((feature) => (
              <li key={feature} className="flex gap-2 text-xs text-muted-foreground">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {orderingEnabled ? (
        <Button asChild size="lg" className="h-11 w-full rounded-xl text-sm">
          <Link
            href={`/checkout/${serviceId}?package=${encodeURIComponent(selected.id)}`}
          >
            Continue with {selected.name} — {formatINR(selected.priceInr)}
          </Link>
        </Button>
      ) : (
        <div className="flex flex-col gap-2">
          <Button size="lg" className="h-11 w-full rounded-xl text-sm" disabled>
            Continue to checkout
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Ordering turns on once Supabase is connected to this project.
          </p>
        </div>
      )}

      <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <ShieldCheck className="size-3.5 shrink-0 text-success" aria-hidden />
        Secure Razorpay checkout · payment verified on the server
      </p>
    </div>
  );
}
