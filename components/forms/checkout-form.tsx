"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { CircleAlert, FileUp, Info, Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import {
  attachOrderFiles,
  createOrder,
  type UploadedFileMeta,
} from "@/app/actions/orders";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { MAX_ORDER_FILES } from "@/lib/constants";
import { formatFileSize } from "@/lib/format";
import { BUCKET_RULES, validateFileForBucket } from "@/lib/storage/config";
import { uploadFile } from "@/lib/storage/upload-client";

export function CheckoutForm({
  serviceId,
  packageId,
  userId,
  uploadsEnabled,
}: {
  serviceId: string;
  packageId: string;
  userId: string;
  uploadsEnabled: boolean;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [requirements, setRequirements] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const rule = BUCKET_RULES["order-files"];

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const accepted: File[] = [];
    for (const file of Array.from(fileList)) {
      const validation = validateFileForBucket("order-files", file);
      if (!validation.ok) {
        toast.error(`${file.name}: ${validation.error}`);
        continue;
      }
      if (files.length + accepted.length >= MAX_ORDER_FILES) {
        toast.error(`You can attach up to ${MAX_ORDER_FILES} files when placing an order.`);
        break;
      }
      accepted.push(file);
    }
    setFiles((current) => [...current, ...accepted]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleSubmit = () => {
    if (requirements.trim().length < 20) {
      setError("Describe your project in at least 20 characters so the creator can start.");
      return;
    }
    setError(null);

    startTransition(async () => {
      const created = await createOrder({
        serviceId,
        packageId,
        requirements,
      });
      if (!created.ok) {
        setError(created.error);
        return;
      }

      const orderId = created.data.orderId;

      if (files.length > 0) {
        if (!uploadsEnabled) {
          toast.warning("Your order is saved, but files could not be uploaded.");
        } else {
          const uploaded: UploadedFileMeta[] = [];
          for (const file of files) {
            const result = await uploadFile("order-files", file, userId);
            if (!result.ok || !result.path) {
              toast.error(
                `${file.name}: ${result.ok ? "Upload failed" : result.error}`,
              );
              toast.info("Your order is saved — upload the files from your order page.");
              router.push(`/dashboard/orders/${orderId}`);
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
            kind: "requirement",
            message: "",
            files: uploaded,
          });
          if (!attached.ok) {
            toast.warning(`Order saved, but files didn't attach: ${attached.error}`);
          }
        }
      }

      toast.success("Order placed. Complete payment to get started.");
      router.push(`/dashboard/orders/${orderId}`);
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {error ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="checkout-requirements" className="text-sm font-medium">
          Project requirements
        </label>
        <Textarea
          id="checkout-requirements"
          rows={6}
          maxLength={2000}
          value={requirements}
          disabled={isPending}
          onChange={(event) => setRequirements(event.target.value)}
          placeholder="Describe what you need: goals, style references, brand colours, deadlines, links to raw files..."
        />
        <p className="text-xs text-muted-foreground">
          {requirements.trim().length}/20 characters minimum · {2000 - requirements.length}{" "}
          characters left
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">Reference files (optional)</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="sr-only"
          accept={rule.mimeTypes.join(",")}
          disabled={isPending || !uploadsEnabled}
          onChange={(event) => addFiles(event.target.files)}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            disabled={isPending || !uploadsEnabled || files.length >= MAX_ORDER_FILES}
            onClick={() => inputRef.current?.click()}
          >
            <Paperclip data-icon="inline-start" aria-hidden />
            Add files ({files.length}/{MAX_ORDER_FILES})
          </Button>
          <span className="text-xs text-muted-foreground">
            {uploadsEnabled
              ? rule.label
              : "Connect Supabase to enable file uploads on orders."}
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

        <Alert className="mt-1">
          <Info aria-hidden />
          <AlertDescription>
            Placing the order saves it as <strong>Pending</strong>. You&apos;ll be taken to
            the order page to pay securely with Razorpay — the creator can accept once
            payment is confirmed.
          </AlertDescription>
        </Alert>
      </div>

      <div>
        <Button
          type="button"
          size="lg"
          className="h-11 rounded-full px-6"
          disabled={isPending}
          onClick={handleSubmit}
        >
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Placing order...
            </>
          ) : (
            "Place order"
          )}
        </Button>
      </div>
    </div>
  );
}
