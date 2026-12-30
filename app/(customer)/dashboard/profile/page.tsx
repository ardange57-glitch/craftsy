import type { Metadata } from "next";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { ProfileForm } from "@/components/forms/profile-form";
import { CustomerShell } from "@/components/shells/customer-shell";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { COMMISSION_RATE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Profile settings",
  robots: { index: false },
};

const ROLE_LABEL = {
  customer: { label: "Customer", tone: "primary" as const },
  creator: { label: "Creator", tone: "info" as const },
  admin: { label: "Administrator", tone: "success" as const },
};

export default async function CustomerProfilePage() {
  const viewer = await requireUser("/dashboard/profile");
  const role = ROLE_LABEL[viewer.profile.role];
  const uploadsEnabled = isSupabaseConfigured();

  return (
    <CustomerShell
      title="Profile settings"
      description="Keep your name and contact details up to date so creators know who they're working with."
      nextPath="/dashboard/profile"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
          <ProfileForm profile={viewer.profile} uploadsEnabled={uploadsEnabled} />
        </section>

        <aside className="flex h-fit flex-col gap-4">
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card">
            <h2 className="font-heading text-base font-bold">Account</h2>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Role</dt>
                <dd>
                  <StatusBadge label={role.label} tone={role.tone} />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="truncate font-medium">{viewer.profile.email}</dd>
              </div>
            </dl>
          </section>

          {viewer.creator ? (
            <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-card">
              <h2 className="font-heading text-base font-bold">Creator studio</h2>
              <p className="text-sm text-muted-foreground">
                Manage your services, orders and earnings in the creator studio.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-1 h-9 w-fit">
                <Link href="/creator/dashboard">Open creator studio</Link>
              </Button>
            </section>
          ) : (
            <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-card">
              <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                <Sparkles className="size-4" aria-hidden />
              </span>
              <h2 className="font-heading text-base font-bold">Start selling on Craftsy</h2>
              <p className="text-sm text-muted-foreground">
                Offer video editing, design or retouching services and keep{" "}
                {Math.round((1 - COMMISSION_RATE) * 100)}% of every order.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-1 h-9 w-fit">
                <Link href="/become-a-creator">Become a creator</Link>
              </Button>
            </section>
          )}
        </aside>
      </div>
    </CustomerShell>
  );
}
