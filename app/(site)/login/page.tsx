import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { LoginForm } from "@/components/forms/login-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { safeNextPath } from "@/lib/action-utils";
import { isSupabaseConfigured, SETUP_ENV_NAMES } from "@/lib/env";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; setup?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next, "/dashboard");
  const configured = isSupabaseConfigured();

  return (
    <section className="bg-surface-soft">
      <div className="shell grid place-items-center py-12 sm:py-16">
        <div className="flex w-full max-w-md flex-col gap-5">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="font-heading text-2xl font-extrabold">
                Welcome back
              </CardTitle>
              <CardDescription>
                Sign in to manage your orders, message creators and download deliverables.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {!configured ? (
                <Alert className="border-primary/20 bg-accent/60">
                  <Info aria-hidden />
                  <AlertTitle>Accounts need Supabase</AlertTitle>
                  <AlertDescription>
                    Add {SETUP_ENV_NAMES} to enable sign in and sign up. You can still
                    browse the demo catalog on the public pages.
                  </AlertDescription>
                </Alert>
              ) : null}
              {params.setup === "required" && configured ? (
                <Alert className="border-primary/20 bg-accent/60">
                  <Info aria-hidden />
                  <AlertTitle>Sign in to continue</AlertTitle>
                  <AlertDescription>
                    That page needs an account. Sign in or create one, then you will be
                    taken straight back.
                  </AlertDescription>
                </Alert>
              ) : null}

              <LoginForm next={next} />
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground">
            New to Craftsy?{" "}
            <Link
              href={`/signup?next=${encodeURIComponent(next)}`}
              className="font-semibold text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
