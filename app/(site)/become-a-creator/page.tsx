import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  ListChecks,
  ShieldCheck,
  UsersRound,
  Wallet,
} from "lucide-react";
import { CreatorProfileForm } from "@/components/forms/creator-profile-form";
import { CreatorStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCurrentCreator, getCurrentProfile } from "@/lib/auth";
import { CREATOR_STATUS_META } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Become a Creator",
  description:
    "Sell your video editing, design, thumbnail and photo retouching services on Craftsy. Keep 85% of every order, set your own packages and get paid securely.",
  alternates: { canonical: "/become-a-creator" },
};

const BENEFITS = [
  {
    icon: Wallet,
    title: "Keep 85% of every order",
    copy: "Craftsy charges a flat 15% platform fee on completed orders — no listing fees and no hidden charges.",
  },
  {
    icon: ListChecks,
    title: "Three packages, your prices",
    copy: "Structure your work as Basic, Standard and Premium packages with your own delivery times and revisions.",
  },
  {
    icon: ShieldCheck,
    title: "Payments you can trust",
    copy: "Customers pay through Razorpay before work starts. Payment is verified on our server, not in the browser.",
  },
  {
    icon: UsersRound,
    title: "Get discovered",
    copy: "Your services appear in category pages, search and the Craftsy home page once your profile is approved.",
  },
];

const AFTER_APPLY = [
  "Submit your creator profile for review — it usually takes less than a day.",
  "Once approved, publish services with your three packages and portfolio.",
  "Accept paid orders, share deliveries and request revisions right on the order page.",
  "Track your earnings in the creator studio. You keep 85% of every completed order.",
];

export default async function BecomeCreatorPage() {
  const profile = await getCurrentProfile();
  const creator = profile ? await getCurrentCreator() : null;

  return (
    <>
      <section className="border-b border-border bg-surface-soft">
        <div className="shell grid gap-10 py-10 sm:py-14 lg:grid-cols-[1fr_420px]">
          <div className="flex flex-col gap-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              For creators
            </p>
            <h1 className="font-heading text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
              Sell your creative services on Craftsy.
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
              Turn editing, design and retouching skills into a steady stream of paid
              orders. You keep 85% of every completed order — we handle payments and the
              order workflow.
            </p>

            <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
              {AFTER_APPLY.map((item) => (
                <li key={item} className="flex gap-2">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <dl className="grid gap-4 sm:grid-cols-2">
              {BENEFITS.map((benefit) => (
                <div key={benefit.title} className="flex gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                    <benefit.icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <dt className="font-heading text-sm font-bold">{benefit.title}</dt>
                    <dd className="text-sm leading-relaxed text-muted-foreground">
                      {benefit.copy}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col gap-4">
            {!profile ? (
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="font-heading text-xl font-extrabold">
                    Apply as a creator
                  </CardTitle>
                  <CardDescription>
                    Sign in or create a free Craftsy account to submit your creator profile.
                    It takes about two minutes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <Button asChild size="lg" className="h-11 w-full rounded-full">
                    <Link
                      href={`/login?next=${encodeURIComponent("/become-a-creator")}`}
                    >
                      Sign in to apply
                      <ArrowRight data-icon="inline-end" aria-hidden />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="h-11 w-full rounded-full">
                    <Link
                      href={`/signup?next=${encodeURIComponent("/become-a-creator")}`}
                    >
                      Create an account
                    </Link>
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    <CreditCard className="mr-1 inline size-3.5" aria-hidden />
                    Indian bank account or UPI required for payouts.
                  </p>
                </CardContent>
              </Card>
            ) : creator ? (
              <Card className="shadow-card">
                <CardHeader>
                  <div className="mb-2 flex items-center gap-2">
                    <CreatorStatusBadge status={creator.status} />
                  </div>
                  <CardTitle className="font-heading text-xl font-extrabold">
                    {creator.status === "approved"
                      ? "Your creator profile is live"
                      : creator.status === "pending"
                        ? "Your application is under review"
                        : "Your profile needs changes"}
                  </CardTitle>
                  <CardDescription>
                    {CREATOR_STATUS_META[creator.status].description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <Button asChild size="lg" className="h-11 w-full rounded-full">
                    <Link href="/creator/dashboard">
                      Open creator studio
                      <ArrowRight data-icon="inline-end" aria-hidden />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="h-11 w-full rounded-full">
                    <Link href="/creator/profile">Edit creator profile</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Card className="shadow-card">
                <CardHeader>
                  <CardTitle className="font-heading text-xl font-extrabold">
                    Apply as a creator
                  </CardTitle>
                  <CardDescription>
                    Tell customers who you are and what you do. We review every profile
                    before it goes live.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <CreatorProfileForm mode="create" />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
