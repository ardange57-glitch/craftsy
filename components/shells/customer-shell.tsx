import type { ReactNode } from "react";
import { LayoutDashboard, Package, UserRound } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireUser } from "@/lib/auth";

export async function CustomerShell({
  eyebrow = "Customer dashboard",
  title,
  description,
  actions,
  nextPath = "/dashboard",
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  nextPath?: string;
  children: ReactNode;
}) {
  const viewer = await requireUser(nextPath);

  return (
    <DashboardShell
      eyebrow={eyebrow}
      title={title}
      description={description}
      homeHref="/dashboard"
      actions={actions}
      user={{
        fullName: viewer.profile.fullName || "Craftsy customer",
        email: viewer.profile.email,
        avatarUrl: viewer.profile.avatarUrl,
        isCreator: Boolean(viewer.creator),
        isAdmin: viewer.isAdmin,
      }}
      nav={[
        { href: "/dashboard", label: "Overview", icon: <LayoutDashboard aria-hidden /> },
        { href: "/dashboard/orders", label: "My orders", icon: <Package aria-hidden /> },
        { href: "/dashboard/profile", label: "Profile", icon: <UserRound aria-hidden /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
