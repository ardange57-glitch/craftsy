import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { SignupForm } from "@/components/forms/signup-form";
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
  title: "Create your account",
  description:
    "Create a free Craftsy account to order creative services, track deliveries and message creators.",
  robots: { index: false },
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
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
                Create your Craftsy account
              </CardTitle>
              <CardDescription>
                Free to join. Order services, track deliveries and become a creator later
                from the same account.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {!configured ? (
                <Alert className="border-primary/20 bg-accent/60">
                  <Info aria-hidden />
                  <AlertTitle>Accounts need Supabase</AlertTitle>
                  <AlertDescription>
                    Add {SETUP_ENV_NAMES} to enable sign up. The public catalog stays
                    browsable in preview mode.
                  </AlertDescription>
                </Alert>
              ) : null}

              <SignupForm next={next} />
            </CardContent>
          </Card>

          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(next)}`}
              className="font-semibold text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
