import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { signOut } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Account suspended",
  robots: { index: false },
};

export default function SuspendedPage() {
  return (
    <section className="bg-surface-soft">
      <div className="shell grid place-items-center py-16">
        <Card className="w-full max-w-md shadow-card">
          <CardHeader>
            <div className="mb-2 flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <ShieldAlert className="size-5" aria-hidden />
            </div>
            <CardTitle className="font-heading text-xl font-extrabold">
              Your account has been suspended
            </CardTitle>
            <CardDescription>
              Suspended accounts cannot place orders, message creators or manage services.
              If you believe this is a mistake, reply to your Craftsy welcome email or
              contact our support team with your registered email address.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <form action={signOut}>
              <Button type="submit" size="lg" className="h-10 w-full">
                Sign out
              </Button>
            </form>
            <Button asChild variant="ghost" size="lg" className="h-10 w-full">
              <Link href="/">Return to home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
