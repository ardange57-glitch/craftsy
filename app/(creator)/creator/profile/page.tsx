import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { CreatorProfileForm } from "@/components/forms/creator-profile-form";
import { CreatorShell } from "@/components/shells/creator-shell";
import { CreatorStatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireCreator } from "@/lib/auth";
import { CREATOR_STATUS_META } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Creator profile",
  robots: { index: false },
};

export default async function CreatorProfilePage() {
  const viewer = await requireCreator();
  const creator = viewer.creator;
  const meta = CREATOR_STATUS_META[creator.status];

  return (
    <CreatorShell
      title="Creator profile"
      description="This is what customers read before ordering. Keep it specific and honest."
      actions={
        creator.status === "approved" ? (
          <Button asChild variant="outline" className="h-10 rounded-full px-4">
            <Link href={`/creators/${creator.id}`} target="_blank">
              View public profile
              <ExternalLink data-icon="inline-end" aria-hidden />
            </Link>
          </Button>
        ) : undefined
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
          <CreatorProfileForm
            mode="update"
            initial={{
              headline: creator.headline,
              bio: creator.bio,
              city: creator.city ?? "",
              skills: creator.skills,
            }}
          />
        </section>

        <aside className="flex h-fit flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-heading text-base font-bold">Application status</h2>
            <div>
              <CreatorStatusBadge status={creator.status} />
            </div>
            <p className="text-sm text-muted-foreground">{meta.description}</p>
            {creator.status === "approved" ? (
              <Button asChild size="sm" className="h-9 w-fit">
                <Link href="/creator/services/new">Create a service</Link>
              </Button>
            ) : null}
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-heading text-base font-bold">Account</h2>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Creator name</dt>
                <dd className="truncate font-medium">{viewer.profile.fullName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="truncate font-medium">{viewer.profile.email}</dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">
              Update your name and photo in{" "}
              <Link href="/dashboard/profile" className="font-semibold underline">
                customer profile settings
              </Link>
              .
            </p>
          </section>
        </aside>
      </div>
    </CreatorShell>
  );
}
