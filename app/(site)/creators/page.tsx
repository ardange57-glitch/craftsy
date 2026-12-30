import type { Metadata } from "next";
import Link from "next/link";
import { UsersRound } from "lucide-react";
import { CreatorCard } from "@/components/creator-card";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { getTopCreators } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Meet Our Creators",
  description:
    "Discover verified video editors, graphic designers, thumbnail artists, photo retouchers and motion designers on Craftsy.",
  alternates: { canonical: "/creators" },
};

export default async function CreatorsPage() {
  const creators = await getTopCreators(24);

  return (
    <>
      <section className="border-b border-border bg-surface-soft">
        <div className="shell flex flex-col gap-3 py-10 sm:py-12">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Creators
          </p>
          <h1 className="font-heading text-3xl font-extrabold sm:text-4xl">
            Meet the creators behind Craftsy
          </h1>
          <p className="max-w-2xl text-pretty text-muted-foreground">
            Independent editors, designers and artists with proven track records. Every
            creator is reviewed before their services go live.
          </p>
        </div>
      </section>

      <section className="shell py-8 sm:py-10">
        {creators.length === 0 ? (
          <EmptyState
            icon={<UsersRound aria-hidden />}
            title="No creators to show yet"
            description="Approved creators with published services will appear here."
            action={
              <Button asChild>
                <Link href="/become-a-creator">Become a creator</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {creators.map((creator) => (
              <CreatorCard key={creator.id} creator={creator} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
