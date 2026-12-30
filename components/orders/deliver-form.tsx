"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { FileUp, Paperclip, Send, X } from "lucide-react";
import { toast } from "sonner";
import { attachOrderFiles, deliverOrder } from "@/app/actions/orders";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { uploadFile } from "@/lib/storage/upload-client";
import { BUCKET_RULES, validateFileForBucket } from "@/lib/storage/config";
import { formatFileSize } from "@/lib/format";

export function DeliverOrderForm({
  orderId,
  userId,
  uploadsEnabled,
  kind,
  isRevision,
}: {
  orderId: string;
  userId: string;
  uploadsEnabled: boolean;
  kind: "deliverable" | "revision_deliverable";
  isRevision: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const rule = BUCKET_RULES["order-files"];

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    const accepted: File[] = [];
    for (const file of incoming) {
      const validation = validateFileForBucket("order-files", file);
      if (!validation.ok) {
        toast.error(`${file.name}: ${validation.error}`);
        continue;
      }
      if (files.length + accepted.length >= 10) {
        toast.error("You can attach up to 10 files per delivery.");
        break;
      }
      accepted.push(file);
    }
    setFiles((current) => [...current, ...accepted]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleSubmit = () => {
    if (!uploadsEnabled) {
      toast.error("Uploads need Supabase to be connected.");
      return;
    }
    if (files.length === 0) {
      toast.error("Attach at least one deliverable file before delivering.");
      return;
    }

    startTransition(async () => {
      const uploaded = [];
      for (const file of files) {
        const result = await uploadFile("order-files", file, userId);
        if (!result.ok) {
          toast.error(`${file.name}: ${result.error}`);
          return;
        }
        if (!result.path) {
          toast.error(`${file.name}: upload did not return a path.`);
          return;
        }
        uploaded.push({
          path: result.path,
          fileName: result.fileName,
          mimeType: result.mimeType,
          sizeBytes: result.sizeBytes,
        });
      }

      const attached = await attachOrderFiles({
        orderId,
        kind,
        message: message.trim(),
        files: uploaded,
      });
      if (!attached.ok) {
        toast.error(attached.error);
        return;
      }

      const delivered = await deliverOrder({ orderId, message: message.trim() });
      if (!delivered.ok) {
        toast.error(delivered.error);
        return;
      }

      toast.success("Delivery sent. The customer has been notified.");
      setFiles([]);
      setMessage("");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="deliver-message" className="text-sm font-medium">
          Delivery note {isRevision ? "(what changed in this revision)" : "(optional)"}
        </label>
        <Textarea
          id="deliver-message"
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Summarise what you delivered, file names and anything the customer should know."
        />
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Deliverable files</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          accept={rule.mimeTypes.join(",")}
          disabled={!uploadsEnabled || isPending}
          onChange={(event) => addFiles(event.target.files)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            disabled={!uploadsEnabled || isPending}
            onClick={() => inputRef.current?.click()}
          >
            <Paperclip data-icon="inline-start" aria-hidden />
            Attach files
          </Button>
          <span className="text-xs text-muted-foreground">
            {uploadsEnabled ? rule.label : "Connect Supabase to enable uploads."}
          </span>
        </div>

        {files.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {files.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-3 py-2 text-sm"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <FileUp className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="truncate font-medium">{file.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatFileSize(file.size)}
                  </span>
                </span>
                <button
                  type="button"
                  className="rounded-full p-1 text-muted-foreground outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/60"
                  aria-label={`Remove ${file.name}`}
                  disabled={isPending}
                  onClick={() =>
                    setFiles((current) => current.filter((_, i) => i !== index))
                  }
                >
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div>
        <Button
          type="button"
          size="lg"
          className="h-11 rounded-full px-6"
          disabled={isPending || !uploadsEnabled}
          onClick={handleSubmit}
        >
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Uploading &amp; delivering...
            </>
          ) : (
            <>
              <Send data-icon="inline-start" aria-hidden />
              {isRevision ? "Send revised delivery" : "Mark as delivered"}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
