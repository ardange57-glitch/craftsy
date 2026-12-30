import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Verification failed",
  robots: { index: false },
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  const expired = reason === "exchange_failed";

  return (
    <main className="flex min-h-svh items-center justify-center bg-surface-soft px-4 py-16">
      <Card className="w-full max-w-md shadow-card">
        <CardHeader>
          <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <CircleAlert className="size-5" aria-hidden />
          </div>
          <CardTitle>We couldn&apos;t verify that link</CardTitle>
          <CardDescription>
            {expired
              ? "This sign-in link has expired or was already used. Request a fresh one by signing in again."
              : "The verification link is incomplete. Open the latest link from your email, or sign in to get a new one."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button asChild size="lg" className="h-10">
            <Link href="/login">Back to sign in</Link>
          </Button>
          <Button asChild variant="ghost" size="lg" className="h-10">
            <Link href="/">Return to home</Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
