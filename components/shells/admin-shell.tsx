import type { ReactNode } from "react";
import {
  BadgeCheck,
  LayoutDashboard,
  MessageSquare,
  Package,
  ShieldCheck,
  ShoppingBag,
  Users,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireAdmin } from "@/lib/auth";

export async function AdminShell({
  title,
  description,
  eyebrow = "Admin console",
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const viewer = await requireAdmin();

  return (
    <DashboardShell
      eyebrow={eyebrow}
      title={title}
      description={description}
      homeHref="/admin"
      user={{
        fullName: viewer.profile.fullName || "Admin",
        email: viewer.profile.email,
        avatarUrl: viewer.profile.avatarUrl,
        isCreator: Boolean(viewer.creator),
        isAdmin: true,
      }}
      nav={[
        { href: "/admin", label: "Overview", icon: <LayoutDashboard aria-hidden /> },
        { href: "/admin/users", label: "Users", icon: <Users aria-hidden /> },
        { href: "/admin/creators", label: "Creators", icon: <BadgeCheck aria-hidden /> },
        { href: "/admin/services", label: "Services", icon: <Package aria-hidden /> },
        { href: "/admin/orders", label: "Orders", icon: <ShoppingBag aria-hidden /> },
        { href: "/admin/reviews", label: "Reviews", icon: <MessageSquare aria-hidden /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}

export function AdminSetupNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning/5 p-5">
      <ShieldCheck className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-base font-bold">Admin tools need the server key</h2>
        <p className="text-sm text-muted-foreground">
          Add <code className="font-mono text-xs">SUPABASE_SERVICE_ROLE_KEY</code> to the
          project environment variables so the admin console can read and moderate data
          across all accounts.
        </p>
      </div>
    </div>
  );
}
