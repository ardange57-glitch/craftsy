"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { updateProfile } from "@/app/actions/profile";
import { UploadField } from "@/components/forms/upload-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type { ProfileView } from "@/lib/types";
import { profileSchema, type ProfileInput } from "@/lib/validation";

export function ProfileForm({
  profile,
  uploadsEnabled,
}: {
  profile: ProfileView;
  uploadsEnabled: boolean;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile.fullName,
      phone: profile.phone ?? "",
      avatarUrl: profile.avatarUrl ?? "",
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await updateProfile(values);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    toast.success("Profile updated");
    router.refresh();
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      {formError ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="profile-avatar">Profile photo</FieldLabel>
          <Controller
            control={form.control}
            name="avatarUrl"
            render={({ field }) => (
              <UploadField
                bucket="avatars"
                userId={profile.id}
                value={field.value ?? ""}
                onChange={field.onChange}
                uploadsEnabled={uploadsEnabled}
                previewClassName="aspect-square rounded-full"
                buttonLabel="Upload photo"
              />
            )}
          />
          <FieldError errors={[form.formState.errors.avatarUrl]} />
        </Field>

        <Field data-invalid={Boolean(form.formState.errors.fullName)}>
          <FieldLabel htmlFor="profile-name">Full name</FieldLabel>
          <Input
            id="profile-name"
            autoComplete="name"
            aria-invalid={Boolean(form.formState.errors.fullName)}
            {...form.register("fullName")}
          />
          <FieldError errors={[form.formState.errors.fullName]} />
        </Field>

        <Field>
          <FieldLabel htmlFor="profile-email">Email address</FieldLabel>
          <Input id="profile-email" value={profile.email} readOnly disabled />
          <FieldDescription>
            Your email is used to sign in and can&apos;t be changed here.
          </FieldDescription>
        </Field>

        <Field data-invalid={Boolean(form.formState.errors.phone)}>
          <FieldLabel htmlFor="profile-phone">Phone number (optional)</FieldLabel>
          <Input
            id="profile-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            aria-invalid={Boolean(form.formState.errors.phone)}
            {...form.register("phone")}
          />
          <FieldDescription>
            Shared with the creator only after you place an order.
          </FieldDescription>
          <FieldError errors={[form.formState.errors.phone]} />
        </Field>
      </FieldGroup>

      <div>
        <Button type="submit" size="lg" className="h-10" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Saving...
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </div>
    </form>
  );
}
