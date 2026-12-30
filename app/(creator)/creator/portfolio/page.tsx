import type { Metadata } from "next";
import { Palette } from "lucide-react";
import {
  PortfolioDeleteButton,
  PortfolioForm,
} from "@/components/creator/portfolio-form";
import { EmptyState } from "@/components/empty-state";
import { MediaPreview } from "@/components/media-preview";
import { CreatorShell } from "@/components/shells/creator-shell";
import { requireCreator } from "@/lib/auth";
import { MAX_PORTFOLIO_ITEMS } from "@/lib/constants";
import { listCreatorPortfolio } from "@/lib/data/creator";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Portfolio",
  robots: { index: false },
};

export default async function CreatorPortfolioPage() {
  const viewer = await requireCreator();
  const items = await listCreatorPortfolio(viewer.supabase, viewer.creator.id);

  return (
    <CreatorShell
      title="Portfolio"
      description="Showcase your best work. Portfolio items appear on your public creator profile alongside your services."
    >
      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div>
          <h2 className="font-heading text-lg font-bold">Add new work</h2>
          <p className="text-sm text-muted-foreground">
            Upload an image or a short MP4/WEBM video and describe the project.
          </p>
        </div>
        <PortfolioForm
          userId={viewer.user.id}
          uploadsEnabled={isSupabaseConfigured()}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-heading text-lg font-bold">
          Your work ({items.length}/{MAX_PORTFOLIO_ITEMS})
        </h2>

        {items.length === 0 ? (
          <EmptyState
            icon={<Palette aria-hidden />}
            title="No portfolio items yet"
            description="Add 2–3 pieces that show the quality customers can expect. Projects with a clear before/after story work best."
          />
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card"
              >
                <MediaPreview
                  src={item.mediaUrl}
                  alt={item.title}
                  className="aspect-[4/3] w-full"
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                />
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <h3 className="font-heading text-base font-bold">{item.title}</h3>
                  {item.description ? (
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  ) : null}
                  <div className="mt-auto pt-2">
                    <PortfolioDeleteButton itemId={item.id} itemTitle={item.title} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </CreatorShell>
  );
}
