"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { MediaPreview } from "@/components/media-preview";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { uploadFile } from "@/lib/storage/upload-client";
import { BUCKET_RULES, type StorageBucket } from "@/lib/storage/config";
import { cn } from "@/lib/utils";

export function UploadField({
  bucket,
  userId,
  value,
  onChange,
  uploadsEnabled,
  previewClassName = "aspect-video",
  buttonLabel = "Upload image",
  showRemove = true,
}: {
  bucket: StorageBucket;
  userId: string;
  value: string;
  onChange: (url: string) => void;
  uploadsEnabled: boolean;
  previewClassName?: string;
  buttonLabel?: string;
  showRemove?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const rule = BUCKET_RULES[bucket];

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const result = await uploadFile(bucket, file, userId);
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    if (!result.url) {
      toast.error("Upload succeeded but no preview URL was returned.");
      return;
    }
    onChange(result.url);
    toast.success("Uploaded");
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-start gap-3">
        {value ? (
          <MediaPreview
            src={value}
            alt="Uploaded preview"
            className={cn("w-36 shrink-0 rounded-xl border border-border", previewClassName)}
            sizes="144px"
          />
        ) : (
          <div
            className={cn(
              "flex w-36 shrink-0 items-center justify-center rounded-xl border border-dashed border-border bg-surface-soft text-muted-foreground",
              previewClassName,
            )}
          >
            <ImagePlus className="size-6" aria-hidden />
          </div>
        )}

        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            className="sr-only"
            accept={rule.mimeTypes.join(",")}
            disabled={!uploadsEnabled || uploading}
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            disabled={!uploadsEnabled || uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <>
                <Spinner data-icon="inline-start" aria-hidden />
                Uploading...
              </>
            ) : (
              <>
                <Upload data-icon="inline-start" aria-hidden />
                {value ? "Replace" : buttonLabel}
              </>
            )}
          </Button>
          {value && showRemove ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9"
              disabled={uploading}
              onClick={() => onChange("")}
            >
              <Trash2 data-icon="inline-start" aria-hidden />
              Remove
            </Button>
          ) : null}
          <p className="max-w-xs text-xs text-muted-foreground">
            {uploadsEnabled
              ? rule.label
              : "Connect Supabase to enable uploads."}
          </p>
        </div>
      </div>
    </div>
  );
}

export function MultiImageField({
  bucket,
  userId,
  values,
  onChange,
  uploadsEnabled,
  max = 6,
}: {
  bucket: StorageBucket;
  userId: string;
  values: string[];
  onChange: (urls: string[]) => void;
  uploadsEnabled: boolean;
  max?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const rule = BUCKET_RULES[bucket];
  const remaining = Math.max(0, max - values.length);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, remaining);
    if (fileList.length > remaining) {
      toast.error(`You can add up to ${max} images.`);
    }
    setUploading(true);
    const next = [...values];
    for (const file of files) {
      const result = await uploadFile(bucket, file, userId);
      if (!result.ok) {
        toast.error(result.error);
        continue;
      }
      if (result.url) next.push(result.url);
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = "";
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-3">
      {values.length > 0 ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {values.map((url) => (
            <li
              key={url}
              className="relative overflow-hidden rounded-xl border border-border"
            >
              <MediaPreview src={url} alt="" className="aspect-[4/3] w-full" sizes="160px" />
              <button
                type="button"
                onClick={() => onChange(values.filter((item) => item !== url))}
                className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-ink/80 text-ink-foreground outline-none transition hover:bg-ink focus-visible:ring-3 focus-visible:ring-ring/50"
                aria-label="Remove image"
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          accept={rule.mimeTypes.join(",")}
          disabled={!uploadsEnabled || uploading || remaining === 0}
          onChange={(event) => handleFiles(event.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9"
          disabled={!uploadsEnabled || uploading || remaining === 0}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Uploading...
            </>
          ) : (
            <>
              <ImagePlus data-icon="inline-start" aria-hidden />
              Add images ({values.length}/{max})
            </>
          )}
        </Button>
        <span className="text-xs text-muted-foreground">
          {uploadsEnabled ? rule.label : "Connect Supabase to enable uploads."}
        </span>
      </div>
    </div>
  );
}
