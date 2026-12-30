import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Palette,
  Package,
  ShoppingBag,
  UserRound,
  Wallet,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireCreator } from "@/lib/auth";

export async function CreatorShell({
  title,
  description,
  eyebrow = "Creator studio",
  actions,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const viewer = await requireCreator();

  return (
    <DashboardShell
      eyebrow={eyebrow}
      title={title}
      description={description}
      homeHref="/creator/dashboard"
      actions={actions}
      user={{
        fullName: viewer.profile.fullName || "Craftsy creator",
        email: viewer.profile.email,
        avatarUrl: viewer.profile.avatarUrl,
        isCreator: true,
        isAdmin: viewer.isAdmin,
      }}
      nav={[
        {
          href: "/creator/dashboard",
          label: "Overview",
          icon: <LayoutDashboard aria-hidden />,
        },
        { href: "/creator/services", label: "Services", icon: <Package aria-hidden /> },
        { href: "/creator/orders", label: "Orders", icon: <ShoppingBag aria-hidden /> },
        { href: "/creator/portfolio", label: "Portfolio", icon: <Palette aria-hidden /> },
        { href: "/creator/earnings", label: "Earnings", icon: <Wallet aria-hidden /> },
        { href: "/creator/profile", label: "Profile", icon: <UserRound aria-hidden /> },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
