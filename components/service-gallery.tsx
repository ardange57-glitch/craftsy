"use client";

import { useState } from "react";
import { MediaPreview } from "@/components/media-preview";
import { cn } from "@/lib/utils";

export function ServiceGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const gallery = images.filter(Boolean);
  const [activeIndex, setActiveIndex] = useState(0);

  if (gallery.length === 0) {
    return (
      <MediaPreview
        src={null}
        alt={title}
        className="aspect-[16/10] w-full rounded-2xl border border-border"
      />
    );
  }

  const active = gallery[Math.min(activeIndex, gallery.length - 1)];

  return (
    <div className="flex flex-col gap-3">
      <MediaPreview
        src={active}
        alt={`${title} — preview ${Math.min(activeIndex, gallery.length - 1) + 1}`}
        className="aspect-[16/10] w-full rounded-2xl border border-border"
        sizes="(min-width: 1024px) 60vw, 100vw"
      />
      {gallery.length > 1 ? (
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
          {gallery.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`Show image ${index + 1} of ${gallery.length}`}
              aria-pressed={index === activeIndex}
              className={cn(
                "overflow-hidden rounded-xl border-2 outline-none transition focus-visible:ring-3 focus-visible:ring-ring/50",
                index === activeIndex
                  ? "border-primary"
                  : "border-transparent opacity-75 hover:opacity-100",
              )}
            >
              <MediaPreview
                src={image}
                alt=""
                className="aspect-[4/3] w-full"
                sizes="120px"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
