"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Eye, EyeOff, Trash2, UserCheck, UserX, X } from "lucide-react";
import { toast } from "sonner";
import {
  deleteReview,
  deleteServiceAsAdmin,
  moderateService,
  reviewCreatorApplication,
  setReviewHidden,
  setUserSuspended,
  updateUserRole,
} from "@/app/actions/admin";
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { CreatorStatus, ServiceStatus, UserRole } from "@/lib/types";

type SimpleResult = { ok: true } | { ok: false; error: string };

function useAdminAction() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<SimpleResult>, successMessage: string) => {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(successMessage);
      router.refresh();
    });
  };

  return { isPending, run };
}

export function SuspendUserButton({
  userId,
  suspended,
  disabled,
}: {
  userId: string;
  suspended: boolean;
  disabled?: boolean;
}) {
  const { isPending, run } = useAdminAction();

  return (
    <Button
      type="button"
      variant={suspended ? "outline" : "destructive"}
      size="sm"
      className="h-8 rounded-full"
      disabled={isPending || disabled}
      title={disabled ? "You can't change your own account" : undefined}
      onClick={() =>
        run(
          () => setUserSuspended({ userId, suspended: !suspended }),
          suspended ? "Account reactivated" : "Account suspended",
        )
      }
    >
      {suspended ? (
        <UserCheck data-icon="inline-start" aria-hidden />
      ) : (
        <UserX data-icon="inline-start" aria-hidden />
      )}
      {isPending ? "Saving..." : suspended ? "Reactivate" : "Suspend"}
    </Button>
  );
}

export function RoleSelect({
  userId,
  role,
  disabled,
}: {
  userId: string;
  role: UserRole;
  disabled?: boolean;
}) {
  const { isPending, run } = useAdminAction();

  return (
    <Select
      value={role}
      disabled={disabled || isPending}
      onValueChange={(value) =>
        run(
          () => updateUserRole({ userId, role: value as UserRole }),
          "Role updated",
        )
      }
    >
      <SelectTrigger
        className="h-8 w-32 rounded-full"
        aria-label="Change user role"
        disabled={disabled || isPending}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value="customer">Customer</SelectItem>
          <SelectItem value="creator">Creator</SelectItem>
          <SelectItem value="admin">Admin</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function CreatorReviewButtons({
  creatorId,
  status,
}: {
  creatorId: string;
  status: CreatorStatus;
}) {
  const { isPending, run } = useAdminAction();

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "approved" ? (
        <Button
          type="button"
          size="sm"
          className="h-8 rounded-full"
          disabled={isPending}
          onClick={() =>
            run(
              () => reviewCreatorApplication({ creatorId, decision: "approved" }),
              "Creator approved",
            )
          }
        >
          <Check data-icon="inline-start" aria-hidden />
          {isPending ? "Saving..." : "Approve"}
        </Button>
      ) : null}
      {status !== "rejected" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-full"
          disabled={isPending}
          onClick={() =>
            run(
              () => reviewCreatorApplication({ creatorId, decision: "rejected" }),
              "Creator application rejected",
            )
          }
        >
          <X data-icon="inline-start" aria-hidden />
          Reject
        </Button>
      ) : null}
    </div>
  );
}

export function ServiceModerationSelect({
  serviceId,
  status,
}: {
  serviceId: string;
  status: ServiceStatus;
}) {
  const { isPending, run } = useAdminAction();

  return (
    <Select
      value={status}
      disabled={isPending}
      onValueChange={(value) =>
        run(
          () =>
            moderateService({
              serviceId,
              status: value as "published" | "paused" | "flagged",
            }),
          "Service status updated",
        )
      }
    >
      <SelectTrigger
        className="h-8 w-32 rounded-full"
        aria-label="Change service status"
        disabled={isPending}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value="published">Published</SelectItem>
          <SelectItem value="paused">Paused</SelectItem>
          <SelectItem value="flagged">Flagged</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function DeleteServiceAdminButton({ serviceId }: { serviceId: string }) {
  const { isPending, run } = useAdminAction();
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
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
            This permanently removes the service and its packages. Services with orders
            can&apos;t be deleted — flag or pause them instead.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep service</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault();
              run(() => deleteServiceAsAdmin(serviceId), "Service deleted");
              setOpen(false);
            }}
          >
            Delete service
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function ReviewModerationButtons({
  reviewId,
  hidden,
}: {
  reviewId: string;
  hidden: boolean;
}) {
  const { isPending, run } = useAdminAction();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-8 rounded-full"
        disabled={isPending}
        onClick={() =>
          run(
            () => setReviewHidden({ reviewId, hidden: !hidden }),
            hidden ? "Review is visible again" : "Review hidden from public pages",
          )
        }
      >
        {hidden ? (
          <Eye data-icon="inline-start" aria-hidden />
        ) : (
          <EyeOff data-icon="inline-start" aria-hidden />
        )}
        {hidden ? "Unhide" : "Hide"}
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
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
            <AlertDialogTitle>Delete this review?</AlertDialogTitle>
            <AlertDialogDescription>
              The review is permanently removed and the service rating recalculates
              without it. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Keep review</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                run(() => deleteReview(reviewId), "Review deleted");
                setOpen(false);
              }}
            >
              Delete review
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function AdminSpinner() {
  return <Spinner aria-hidden />;
}
