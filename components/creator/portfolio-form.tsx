"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addPortfolioItem, deletePortfolioItem } from "@/app/actions/creator";
import { UploadField } from "@/components/forms/upload-field";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { isVideoUrl } from "@/components/media-preview";

export function PortfolioForm({
  userId,
  uploadsEnabled,
}: {
  userId: string;
  uploadsEnabled: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (title.trim().length < 2) {
      toast.error("Give this work a title (at least 2 characters).");
      return;
    }
    if (!mediaUrl) {
      toast.error("Upload an image or video for this portfolio item first.");
      return;
    }

    startTransition(async () => {
      const result = await addPortfolioItem({
        title,
        description,
        mediaType: isVideoUrl(mediaUrl) ? "video" : "image",
        mediaUrl,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Added to your portfolio");
      setTitle("");
      setDescription("");
      setMediaUrl("");
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="portfolio-title">Title</FieldLabel>
          <Input
            id="portfolio-title"
            value={title}
            maxLength={80}
            placeholder="Monsoon street-style reel"
            onChange={(event) => setTitle(event.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="portfolio-description">Short description</FieldLabel>
          <Textarea
            id="portfolio-description"
            rows={2}
            maxLength={300}
            value={description}
            placeholder="What was the project? Tools used? Result?"
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>
      </div>

      <Field>
        <FieldLabel htmlFor="portfolio-media">Media</FieldLabel>
        <UploadField
          bucket="portfolios"
          userId={userId}
          value={mediaUrl}
          onChange={setMediaUrl}
          uploadsEnabled={uploadsEnabled}
          previewClassName="aspect-[4/3]"
          buttonLabel="Upload image or video"
        />
        <FieldDescription>
          Images up to 5 MB, MP4 or WEBM videos up to 25 MB.
        </FieldDescription>
      </Field>

      <div>
        <Button
          type="button"
          size="lg"
          className="h-10 rounded-full px-5"
          disabled={isPending}
          onClick={handleSubmit}
        >
          {isPending ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Adding...
            </>
          ) : (
            <>
              <Plus data-icon="inline-start" aria-hidden />
              Add to portfolio
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

export function PortfolioDeleteButton({
  itemId,
  itemTitle,
}: {
  itemId: string;
  itemTitle: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deletePortfolioItem(itemId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success("Portfolio item removed");
      router.refresh();
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-8 rounded-full"
          aria-label={`Delete ${itemTitle} from portfolio`}
        >
          <Trash2 data-icon="inline-start" aria-hidden />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove this portfolio item?</AlertDialogTitle>
          <AlertDialogDescription>
            “{itemTitle}” will be removed from your public profile. This can&apos;t be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep it</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              handleDelete();
            }}
          >
            {isPending ? "Removing..." : "Remove item"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
