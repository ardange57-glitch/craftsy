"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { UserMenu, type HeaderUser } from "@/components/user-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/services", label: "Explore services", match: ["/services", "/categories"] },
  { href: "/#categories", label: "Categories", match: [] as string[] },
  { href: "/become-a-creator", label: "Become a creator", match: ["/become-a-creator"] },
];

function isActive(pathname: string, match: string[]) {
  return match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function HeaderNav({ user }: { user: HeaderUser | null }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="shell flex h-16 items-center gap-2">
        <Logo />

        <nav aria-label="Primary" className="ml-4 hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.match);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium outline-none transition hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                  active ? "bg-muted text-foreground" : "text-muted-foreground",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <form
            action="/services"
            role="search"
            className="relative hidden w-56 md:block lg:w-64"
          >
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              name="q"
              type="search"
              placeholder="Search services..."
              aria-label="Search services"
              maxLength={80}
              className="h-9 rounded-full border-transparent bg-muted pl-9 focus-visible:border-ring focus-visible:bg-background"
            />
          </form>

          {user ? (
            <UserMenu user={user} />
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button asChild variant="ghost" className="h-9 px-3">
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild className="h-9 rounded-full px-4">
                <Link href="/signup">Get started</Link>
              </Button>
            </div>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon-lg"
                className="lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu aria-hidden />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[86%] max-w-sm overflow-y-auto p-5">
              <SheetHeader className="p-0">
                <SheetTitle asChild>
                  <span>
                    <Logo />
                  </span>
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Navigation and search
                </SheetDescription>
              </SheetHeader>

              <form action="/services" role="search" className="relative mt-5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  name="q"
                  type="search"
                  placeholder="Search services..."
                  aria-label="Search services"
                  maxLength={80}
                  className="h-10 rounded-full bg-muted pl-9"
                />
              </form>

              <nav aria-label="Mobile" className="mt-5 flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <SheetClose asChild key={link.href}>
                    <Link
                      href={link.href}
                      className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
                    >
                      {link.label}
                    </Link>
                  </SheetClose>
                ))}
                <SheetClose asChild>
                  <Link
                    href="/services"
                    className="rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  >
                    All categories
                  </Link>
                </SheetClose>
              </nav>

              <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5">
                {user ? (
                  <>
                    <SheetClose asChild>
                      <Button asChild className="h-10 rounded-full">
                        <Link href="/dashboard">Go to dashboard</Link>
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button asChild variant="outline" className="h-10 rounded-full">
                        <Link href={user.isCreator ? "/creator/dashboard" : "/become-a-creator"}>
                          <Sparkles aria-hidden />
                          {user.isCreator ? "Creator studio" : "Become a creator"}
                        </Link>
                      </Button>
                    </SheetClose>
                  </>
                ) : (
                  <>
                    <SheetClose asChild>
                      <Button asChild className="h-10 rounded-full">
                        <Link href="/signup">Get started</Link>
                      </Button>
                    </SheetClose>
                    <SheetClose asChild>
                      <Button asChild variant="outline" className="h-10 rounded-full">
                        <Link href="/login">Sign in</Link>
                      </Button>
                    </SheetClose>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
