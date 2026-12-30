import Link from "next/link";
import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { DashboardNav, type DashboardNavItem } from "@/components/dashboard-nav";
import { Logo } from "@/components/logo";
import { UserMenu, type HeaderUser } from "@/components/user-menu";
import { Button } from "@/components/ui/button";

export function DashboardShell({
  eyebrow,
  title,
  description,
  nav,
  user,
  homeHref,
  actions,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  nav: DashboardNavItem[];
  user: HeaderUser;
  homeHref: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-surface-soft">
      <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="shell flex h-16 items-center gap-3">
          <Logo href={homeHref} />
          <div className="ml-auto flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/">
                View site
                <ExternalLink data-icon="inline-end" aria-hidden />
              </Link>
            </Button>
            <UserMenu user={user} />
          </div>
        </div>
      </header>

      <div className="shell flex flex-1 items-start gap-8 py-6 lg:py-10">
        <aside className="sticky top-24 hidden w-56 shrink-0 lg:block">
          <DashboardNav items={nav} />
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                {eyebrow}
              </p>
              <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
              {description ? (
                <p className="max-w-2xl text-pretty text-sm text-muted-foreground sm:text-base">
                  {description}
                </p>
              ) : null}
            </div>
            {actions ? (
              <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>
            ) : null}
          </div>

          <div className="mb-6 lg:hidden">
            <DashboardNav items={nav} variant="tabs" />
          </div>

          <div className="flex flex-col gap-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
