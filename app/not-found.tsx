import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-surface-soft">
      <header className="shell flex h-16 items-center">
        <Logo />
      </header>
      <main className="shell flex flex-1 flex-col items-center justify-center gap-4 py-16 text-center">
        <p className="font-heading text-sm font-semibold uppercase tracking-[0.16em] text-primary">
          404
        </p>
        <h1 className="font-heading text-3xl font-extrabold sm:text-4xl">
          We couldn&apos;t find that page
        </h1>
        <p className="max-w-md text-pretty text-muted-foreground">
          The link may be broken, or the page was moved. Try exploring services or head
          back to the home page.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild className="h-10 rounded-full px-5">
            <Link href="/">Back to home</Link>
          </Button>
          <Button asChild variant="outline" className="h-10 rounded-full px-5">
            <Link href="/services">Explore services</Link>
          </Button>
        </div>
      </main>
    </div>
  );
}
