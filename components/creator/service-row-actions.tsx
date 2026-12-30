"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Pause, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteService, setServiceStatus } from "@/app/actions/creator";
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
import { Spinner } from "@/components/ui/spinner";
import type { ServiceStatus } from "@/lib/types";

export function ServiceRowActions({
  serviceId,
  status,
  approved,
  redirectAfterDelete = false,
}: {
  serviceId: string;
  status: ServiceStatus;
  approved: boolean;
  redirectAfterDelete?: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const changeStatus = (action: "publish" | "pause") => {
    startTransition(async () => {
      const result = await setServiceStatus(serviceId, action);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(action === "publish" ? "Service published" : "Service paused");
      router.refresh();
    });
  };

  const handleDelete = () => {
    startTransition(async () => {
      const result = await deleteService(serviceId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setDeleteOpen(false);
      toast.success("Service deleted");
      if (redirectAfterDelete) {
        router.push("/creator/services");
      }
      router.refresh();
    });
  };

  const canPublish = status === "draft" || status === "paused";
  const canPause = status === "published";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canPublish ? (
        <Button
          type="button"
          size="sm"
          className="h-8 rounded-full"
          disabled={isPending || !approved}
          title={
            approved
              ? undefined
              : "Publishing unlocks once your creator profile is approved"
          }
          onClick={() => changeStatus("publish")}
        >
          <Play data-icon="inline-start" aria-hidden />
          Publish
        </Button>
      ) : null}

      {canPause ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-full"
          disabled={isPending}
          onClick={() => changeStatus("pause")}
        >
          <Pause data-icon="inline-start" aria-hidden />
          Pause
        </Button>
      ) : null}

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
            disabled={isPending}
          >
            <Trash2 data-icon="inline-start" aria-hidden />
            Delete
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this service?</AlertDialogTitle>
            <AlertDialogDescription>
              The service and its three packages will be removed permanently. Services with
              existing orders can&apos;t be deleted — pause them instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Keep service</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                handleDelete();
              }}
            >
              {isPending ? (
                <>
                  <Spinner data-icon="inline-start" aria-hidden />
                  Deleting...
                </>
              ) : (
                "Delete service"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
