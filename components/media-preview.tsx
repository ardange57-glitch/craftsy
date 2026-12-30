import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function isVideoUrl(url: string) {
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(url);
}

export function MediaPreview({
  src,
  alt,
  className,
  sizes = "100vw",
  imageClassName,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  sizes?: string;
  imageClassName?: string;
}) {
  if (!src) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-muted text-muted-foreground",
          className,
        )}
      >
        <ImageIcon className="size-8" aria-hidden />
      </div>
    );
  }

  if (isVideoUrl(src)) {
    return (
      <div className={cn("relative overflow-hidden bg-ink", className)}>
        <video
          src={src}
          muted
          playsInline
          preload="metadata"
          className={cn("absolute inset-0 size-full object-cover", imageClassName)}
        />
        <span className="absolute bottom-2 right-2 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-semibold text-ink-foreground">
          Video
        </span>
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        className={cn("object-cover", imageClassName)}
      />
    </div>
  );
}
