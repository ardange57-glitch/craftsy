"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Info } from "lucide-react";
import { toast } from "sonner";
import { createService, updateService } from "@/app/actions/creator";
import { MultiImageField, UploadField } from "@/components/forms/upload-field";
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { TIER_META, TIERS } from "@/lib/constants";
import type { ServiceInput } from "@/lib/validation";
import { serviceSchema } from "@/lib/validation";
import { cn } from "@/lib/utils";

type CategoryOption = { id: string; name: string; slug: string; icon: string };

export type ServiceFormInitial = {
  id?: string;
  title: string;
  categoryId: string;
  description: string;
  tags: string[];
  thumbnailUrl: string;
  galleryUrls: string[];
  packages: {
    basic: ServiceInput["packages"]["basic"];
    standard: ServiceInput["packages"]["standard"];
    premium: ServiceInput["packages"]["premium"];
  };
};

const EMPTY_SERVICE: ServiceFormInitial = {
  title: "",
  categoryId: "",
  description: "",
  tags: [],
  thumbnailUrl: "",
  galleryUrls: [],
  packages: {
    basic: {
      name: "Basic",
      description: "",
      priceInr: 499,
      deliveryDays: 3,
      revisions: 1,
      features: [],
    },
    standard: {
      name: "Standard",
      description: "",
      priceInr: 999,
      deliveryDays: 5,
      revisions: 2,
      features: [],
    },
    premium: {
      name: "Premium",
      description: "",
      priceInr: 1999,
      deliveryDays: 7,
      revisions: 3,
      features: [],
    },
  },
};

function TagsField({
  id,
  value,
  onChange,
  invalid,
}: {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
  invalid?: boolean;
}) {
  const [text, setText] = useState(value.join(", "));

  return (
    <Input
      id={id}
      value={text}
      maxLength={200}
      placeholder="Reels, Instagram, Captions, Sound design"
      aria-invalid={invalid}
      onChange={(event) => {
        setText(event.target.value);
        onChange(
          event.target.value
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
            .slice(0, 8),
        );
      }}
    />
  );
}

function LinesField({
  id,
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  id: string;
  value: string[];
  onChange: (lines: string[]) => void;
  placeholder?: string;
  rows?: number;
}) {
  const [text, setText] = useState(value.join("\n"));

  return (
    <Textarea
      id={id}
      rows={rows}
      value={text}
      placeholder={placeholder}
      onChange={(event) => {
        setText(event.target.value);
        onChange(
          event.target.value
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
            .slice(0, 10),
        );
      }}
    />
  );
}

export function ServiceForm({
  categories,
  initial,
  userId,
  uploadsEnabled,
}: {
  categories: CategoryOption[];
  initial?: ServiceFormInitial;
  userId: string;
  uploadsEnabled: boolean;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);
  const isEdit = Boolean(initial?.id);

  const form = useForm<ServiceInput>({
    resolver: zodResolver(serviceSchema),
    defaultValues: initial ?? EMPTY_SERVICE,
  });

  const { errors } = form.formState;
  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = initial?.id
      ? await updateService(initial.id, values)
      : await createService(values);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    if (initial?.id) {
      toast.success("Service saved");
      router.refresh();
      return;
    }

    toast.success("Service saved as a draft");
    router.push(`/creator/services/${result.data.serviceId}/edit`);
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

      <div className="flex flex-col gap-1">
        <h3 className="sr-only">Service basics</h3>
      </div>

      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div>
          <h3 className="font-heading text-lg font-bold">Service basics</h3>
          <p className="text-sm text-muted-foreground">
            Customers see this first. Be specific about what you deliver.
          </p>
        </div>

        <FieldGroup>
          <Field data-invalid={Boolean(errors.title)}>
            <FieldLabel htmlFor="service-title">Service title</FieldLabel>
            <Input
              id="service-title"
              placeholder="Professional Instagram Reel Editing"
              aria-invalid={Boolean(errors.title)}
              {...form.register("title")}
            />
            <FieldError errors={[errors.title]} />
          </Field>

          <Field data-invalid={Boolean(errors.categoryId)}>
            <FieldLabel htmlFor="service-category">Category</FieldLabel>
            <Controller
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    id="service-category"
                    className="h-9 w-full"
                    aria-invalid={Boolean(errors.categoryId)}
                  >
                    <SelectValue placeholder="Choose a category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              )}
            />
            <FieldError errors={[errors.categoryId]} />
          </Field>

          <Field data-invalid={Boolean(errors.description)}>
            <FieldLabel htmlFor="service-description">Description</FieldLabel>
            <Textarea
              id="service-description"
              rows={7}
              placeholder="Describe what customers get, what you need from them, and who this service is best for. Separate paragraphs with a blank line."
              aria-invalid={Boolean(errors.description)}
              {...form.register("description")}
            />
            <FieldDescription>
              Minimum 40 characters. Clear scope means fewer revision rounds.
            </FieldDescription>
            <FieldError errors={[errors.description]} />
          </Field>

          <Field data-invalid={Boolean(errors.tags)}>
            <FieldLabel htmlFor="service-tags">Tags</FieldLabel>
            <Controller
              control={form.control}
              name="tags"
              render={({ field }) => (
                <TagsField
                  id="service-tags"
                  value={field.value ?? []}
                  onChange={field.onChange}
                  invalid={Boolean(errors.tags)}
                />
              )}
            />
            <FieldDescription>
              Separate tags with commas. Up to 8 tags, each under 24 characters.
            </FieldDescription>
            <FieldError errors={[errors.tags]} />
          </Field>
        </FieldGroup>
      </section>

      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div>
          <h3 className="font-heading text-lg font-bold">Media</h3>
          <p className="text-sm text-muted-foreground">
            A strong thumbnail wins the click. Add up to 6 gallery images.
          </p>
        </div>

        <Field data-invalid={Boolean(errors.thumbnailUrl)}>
          <FieldLabel htmlFor="service-thumbnail">Thumbnail</FieldLabel>
          <Controller
            control={form.control}
            name="thumbnailUrl"
            render={({ field }) => (
              <UploadField
                bucket="service-media"
                userId={userId}
                value={field.value ?? ""}
                onChange={field.onChange}
                uploadsEnabled={uploadsEnabled}
                previewClassName="aspect-[4/3]"
                buttonLabel="Upload thumbnail"
              />
            )}
          />
          <FieldError errors={[errors.thumbnailUrl]} />
        </Field>

        <Field data-invalid={Boolean(errors.galleryUrls)}>
          <FieldLabel htmlFor="service-gallery">Gallery</FieldLabel>
          <Controller
            control={form.control}
            name="galleryUrls"
            render={({ field }) => (
              <MultiImageField
                bucket="service-media"
                userId={userId}
                values={field.value ?? []}
                onChange={field.onChange}
                uploadsEnabled={uploadsEnabled}
                max={6}
              />
            )}
          />
          <FieldError errors={[errors.galleryUrls]} />
        </Field>
      </section>

      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
        <div>
          <h3 className="font-heading text-lg font-bold">Packages</h3>
          <p className="text-sm text-muted-foreground">
            Every service has three packages. Customers pay the price you set here —
            Craftsy keeps a 15% platform fee on completed orders.
          </p>
        </div>

        <div className="flex flex-col gap-5">
          {TIERS.map((tier) => {
            const tierErrors = errors.packages?.[tier];
            return (
              <fieldset
                key={tier}
                className={cn(
                  "flex flex-col gap-4 rounded-2xl border p-4 sm:p-5",
                  tier === "standard"
                    ? "border-primary/40 bg-accent/30"
                    : "border-border bg-surface-soft/60",
                )}
              >
                <legend className="flex flex-wrap items-center gap-2 px-1 font-heading text-base font-bold">
                  {TIER_META[tier].label} package
                  {tier === "standard" ? (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                      Most popular
                    </span>
                  ) : null}
                </legend>
                <p className="-mt-2 text-xs text-muted-foreground">
                  {TIER_META[tier].blurb}
                </p>

                <FieldGroup className="gap-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field data-invalid={Boolean(tierErrors?.name)}>
                      <FieldLabel htmlFor={`${tier}-name`}>Package name</FieldLabel>
                      <Input
                        id={`${tier}-name`}
                        aria-invalid={Boolean(tierErrors?.name)}
                        {...form.register(`packages.${tier}.name`)}
                      />
                      <FieldError errors={[tierErrors?.name]} />
                    </Field>
                    <Field data-invalid={Boolean(tierErrors?.priceInr)}>
                      <FieldLabel htmlFor={`${tier}-price`}>Price (INR)</FieldLabel>
                      <Input
                        id={`${tier}-price`}
                        type="number"
                        min={49}
                        max={500000}
                        step={1}
                        inputMode="numeric"
                        aria-invalid={Boolean(tierErrors?.priceInr)}
                        {...form.register(`packages.${tier}.priceInr`, {
                          valueAsNumber: true,
                        })}
                      />
                      <FieldError errors={[tierErrors?.priceInr]} />
                    </Field>
                  </div>

                  <Field data-invalid={Boolean(tierErrors?.description)}>
                    <FieldLabel htmlFor={`${tier}-description`}>
                      Short description
                    </FieldLabel>
                    <Input
                      id={`${tier}-description`}
                      placeholder="What makes this package valuable?"
                      aria-invalid={Boolean(tierErrors?.description)}
                      {...form.register(`packages.${tier}.description`)}
                    />
                    <FieldError errors={[tierErrors?.description]} />
                  </Field>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field data-invalid={Boolean(tierErrors?.deliveryDays)}>
                      <FieldLabel htmlFor={`${tier}-days`}>Delivery days</FieldLabel>
                      <Input
                        id={`${tier}-days`}
                        type="number"
                        min={1}
                        max={90}
                        step={1}
                        inputMode="numeric"
                        aria-invalid={Boolean(tierErrors?.deliveryDays)}
                        {...form.register(`packages.${tier}.deliveryDays`, {
                          valueAsNumber: true,
                        })}
                      />
                      <FieldError errors={[tierErrors?.deliveryDays]} />
                    </Field>

                    <Field data-invalid={Boolean(tierErrors?.revisions)}>
                      <FieldLabel htmlFor={`${tier}-revisions`}>Revisions</FieldLabel>
                      <Input
                        id={`${tier}-revisions`}
                        type="number"
                        min={0}
                        max={20}
                        step={1}
                        inputMode="numeric"
                        aria-invalid={Boolean(tierErrors?.revisions)}
                        {...form.register(`packages.${tier}.revisions`, {
                          valueAsNumber: true,
                        })}
                      />
                      <FieldError errors={[tierErrors?.revisions]} />
                    </Field>
                  </div>

                  <Field data-invalid={Boolean(tierErrors?.features)}>
                    <FieldLabel htmlFor={`${tier}-features`}>
                      What&apos;s included
                    </FieldLabel>
                    <Controller
                      control={form.control}
                      name={`packages.${tier}.features`}
                      render={({ field }) => (
                        <LinesField
                          id={`${tier}-features`}
                          value={field.value ?? []}
                          onChange={field.onChange}
                          rows={5}
                          placeholder={"Up to 30-second vertical edit\nCaptions and sound design\n1 revision included"}
                        />
                      )}
                    />
                    <FieldDescription>
                      One feature per line. Up to 10 lines.
                    </FieldDescription>
                    <FieldError errors={[tierErrors?.features]} />
                  </Field>
                </FieldGroup>
              </fieldset>
            );
          })}
        </div>

        <Alert>
          <Info aria-hidden />
          <AlertDescription>
            Services are saved as drafts first. You can publish from the services list once
            your creator profile is approved.
          </AlertDescription>
        </Alert>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          size="lg"
          className="h-11 rounded-full px-6"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              Saving...
            </>
          ) : isEdit ? (
            "Save changes"
          ) : (
            "Save draft"
          )}
        </Button>
        <Button asChild variant="ghost" size="lg" className="h-11 rounded-full px-6">
          <Link href="/creator/services">Back to services</Link>
        </Button>
      </div>
    </form>
  );
}
