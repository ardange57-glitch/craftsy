import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { ServiceForm } from "@/components/forms/service-form";
import { CreatorShell } from "@/components/shells/creator-shell";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { requireCreator } from "@/lib/auth";
import { getCreatorCategories } from "@/lib/data/creator";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "New service",
  robots: { index: false },
};

export default async function NewServicePage() {
  const viewer = await requireCreator();
  const categories = await getCreatorCategories(viewer.supabase);
  const approved = viewer.creator.status === "approved";

  return (
    <CreatorShell
      title="Create a service"
      description="Describe what you deliver, add a strong thumbnail and set your three package prices."
      actions={
        <Button asChild variant="outline" className="h-10 rounded-full px-4">
          <Link href="/creator/services">Back to services</Link>
        </Button>
      }
    >
      {!approved ? (
        <Alert className="border-warning/30 bg-warning/5">
          <Info aria-hidden />
          <AlertTitle>Your profile is still under review</AlertTitle>
          <AlertDescription>
            You can save this service as a draft now. Publishing unlocks as soon as our
            team approves your creator profile.
          </AlertDescription>
        </Alert>
      ) : null}

      <ServiceForm
        categories={categories}
        userId={viewer.user.id}
        uploadsEnabled={isSupabaseConfigured()}
      />
    </CreatorShell>
  );
}
