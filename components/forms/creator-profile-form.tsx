"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { becomeCreator, updateCreatorProfile } from "@/app/actions/creator";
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
import { Textarea } from "@/components/ui/textarea";
import { SKILL_SUGGESTIONS } from "@/lib/constants";
import {
  creatorProfileSchema,
  type CreatorProfileInput,
} from "@/lib/validation";

function SkillsInput({
  value,
  onChange,
  id,
  invalid,
}: {
  value: string[];
  onChange: (skills: string[]) => void;
  id: string;
  invalid?: boolean;
}) {
  const [draft, setDraft] = useState("");

  const addSkill = (raw: string) => {
    const skill = raw.trim().slice(0, 40);
    if (!skill) return;
    if (value.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setDraft("");
      return;
    }
    if (value.length >= 10) {
      toast.error("You can add up to 10 skills.");
      return;
    }
    onChange([...value, skill]);
    setDraft("");
  };

  const suggestions = SKILL_SUGGESTIONS.filter(
    (suggestion) =>
      !value.some((item) => item.toLowerCase() === suggestion.toLowerCase()),
  ).slice(0, 8);

  return (
    <div className="flex flex-col gap-2.5">
      {value.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Selected skills">
          {value.map((skill) => (
            <li key={skill}>
              <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">
                {skill}
                <button
                  type="button"
                  onClick={() => onChange(value.filter((item) => item !== skill))}
                  className="rounded-full p-0.5 outline-none hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring/60"
                  aria-label={`Remove ${skill}`}
                >
                  <X className="size-3" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          maxLength={40}
          placeholder="e.g. After Effects"
          aria-invalid={invalid}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== ",") return;
            // Safari Desktop reports the end of IME composition as keyCode 229.
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            addSkill(draft);
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="h-8 shrink-0"
          onClick={() => addSkill(draft)}
          disabled={!draft.trim()}
        >
          <Plus data-icon="inline-start" aria-hidden />
          Add
        </Button>
      </div>

      {suggestions.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addSkill(suggestion)}
              className="rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground outline-none transition hover:border-primary/50 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              + {suggestion}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function CreatorProfileForm({
  mode,
  initial,
}: {
  mode: "create" | "update";
  initial?: CreatorProfileInput;
}) {
  const router = useRouter();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<CreatorProfileInput>({
    resolver: zodResolver(creatorProfileSchema),
    defaultValues: initial ?? {
      headline: "",
      bio: "",
      city: "",
      skills: [],
    },
  });

  const isSubmitting = form.formState.isSubmitting;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result =
      mode === "create"
        ? await becomeCreator(values)
        : await updateCreatorProfile(values);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    toast.success(
      mode === "create"
        ? "Creator profile submitted for review"
        : "Creator profile updated",
    );
    if (mode === "create") {
      router.push("/creator/dashboard");
    }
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
        <Field data-invalid={Boolean(form.formState.errors.headline)}>
          <FieldLabel htmlFor="creator-headline">Professional headline</FieldLabel>
          <Input
            id="creator-headline"
            placeholder="Video Editor · Reels & YouTube"
            aria-invalid={Boolean(form.formState.errors.headline)}
            {...form.register("headline")}
          />
          <FieldDescription>
            One line that tells customers what you do best (10–100 characters).
          </FieldDescription>
          <FieldError errors={[form.formState.errors.headline]} />
        </Field>

        <Field data-invalid={Boolean(form.formState.errors.city)}>
          <FieldLabel htmlFor="creator-city">City</FieldLabel>
          <Input
            id="creator-city"
            placeholder="Mumbai"
            autoComplete="address-level2"
            aria-invalid={Boolean(form.formState.errors.city)}
            {...form.register("city")}
          />
          <FieldError errors={[form.formState.errors.city]} />
        </Field>

        <Field data-invalid={Boolean(form.formState.errors.bio)}>
          <FieldLabel htmlFor="creator-bio">About you</FieldLabel>
          <Textarea
            id="creator-bio"
            rows={6}
            placeholder="Share your experience, the tools you use and how you like to work with clients."
            aria-invalid={Boolean(form.formState.errors.bio)}
            {...form.register("bio")}
          />
          <FieldDescription>
            Customers read this before ordering. Minimum 40 characters.
          </FieldDescription>
          <FieldError errors={[form.formState.errors.bio]} />
        </Field>

        <Field data-invalid={Boolean(form.formState.errors.skills)}>
          <FieldLabel htmlFor="creator-skill-input">Skills</FieldLabel>
          <Controller
            control={form.control}
            name="skills"
            render={({ field }) => (
              <SkillsInput
                id="creator-skill-input"
                value={field.value ?? []}
                onChange={field.onChange}
                invalid={Boolean(form.formState.errors.skills)}
              />
            )}
          />
          <FieldDescription>
            Add the tools and specialties you want customers to find you for.
          </FieldDescription>
          <FieldError errors={[form.formState.errors.skills]} />
        </Field>
      </FieldGroup>

      <div>
        <Button type="submit" size="lg" className="h-11 rounded-full px-6" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" aria-hidden />
              {mode === "create" ? "Submitting..." : "Saving..."}
            </>
          ) : mode === "create" ? (
            "Submit for review"
          ) : (
            "Save creator profile"
          )}
        </Button>
      </div>
    </form>
  );
}
