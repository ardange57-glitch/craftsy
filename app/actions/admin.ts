"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { failure, success, validationFailure } from "@/lib/action-utils";
import { getViewer, type Viewer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/lib/types";

const idSchema = z.string().trim().min(1).max(64);

type AdminContext =
  | { ok: true; admin: SupabaseClient; viewer: Viewer }
  | { ok: false; error: string };

async function getAdmin(): Promise<AdminContext> {
  const viewer = await getViewer();
  if (!viewer) return { ok: false, error: "Please sign in to continue." };
  if (!viewer.isAdmin) return { ok: false, error: "Admin access is required." };
  const admin = createAdminClient();
  if (!admin) {
    return {
      ok: false,
      error:
        "Admin actions need SUPABASE_SERVICE_ROLE_KEY on the server. Add it to the project environment variables.",
    };
  }
  return { ok: true, admin, viewer };
}

function revalidateAdminSurfaces(extra?: string[]) {
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/creators");
  revalidatePath("/admin/services");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/reviews");
  for (const path of extra ?? []) revalidatePath(path);
}

const userStatusSchema = z.object({
  userId: idSchema,
  suspended: z.boolean(),
});

export async function setUserSuspended(input: {
  userId: string;
  suspended: boolean;
}): Promise<ActionResult> {
  const parsed = userStatusSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const context = await getAdmin();
  if (!context.ok) return failure(context.error);
  const { admin, viewer } = context;

  if (parsed.data.userId === viewer.user.id) {
    return failure("You cannot suspend your own account.");
  }

  const { error } = await admin
    .from("profiles")
    .update({ is_suspended: parsed.data.suspended, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.userId);

  if (error) {
    console.error("[v0] setUserSuspended failed", error.code, error.message);
    return failure("We could not update that account. Please try again.");
  }

  revalidateAdminSurfaces();
  return success();
}

const roleSchema = z.object({
  userId: idSchema,
  role: z.enum(["customer", "creator", "admin"]),
});

export async function updateUserRole(input: {
  userId: string;
  role: "customer" | "creator" | "admin";
}): Promise<ActionResult> {
  const parsed = roleSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const context = await getAdmin();
  if (!context.ok) return failure(context.error);
  const { admin, viewer } = context;

  if (parsed.data.userId === viewer.user.id) {
    return failure("You cannot change your own role. Ask another admin to do it.");
  }

  const { error } = await admin
    .from("profiles")
    .update({ role: parsed.data.role, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.userId);

  if (error) {
    console.error("[v0] updateUserRole failed", error.code, error.message);
    return failure("We could not update that role. Please try again.");
  }

  revalidateAdminSurfaces();
  return success();
}

const creatorReviewSchema = z.object({
  creatorId: idSchema,
  decision: z.enum(["approved", "rejected"]),
});

export async function reviewCreatorApplication(input: {
  creatorId: string;
  decision: "approved" | "rejected";
}): Promise<ActionResult> {
  const parsed = creatorReviewSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const context = await getAdmin();
  if (!context.ok) return failure(context.error);
  const { admin } = context;

  const { data: creator } = await admin
    .from("creator_profiles")
    .select("id, user_id, status")
    .eq("id", parsed.data.creatorId)
    .maybeSingle();

  if (!creator) return failure("Creator application not found.");

  const now = new Date().toISOString();
  const { error } = await admin
    .from("creator_profiles")
    .update({
      status: parsed.data.decision,
      approved_at: parsed.data.decision === "approved" ? now : null,
      updated_at: now,
    })
    .eq("id", parsed.data.creatorId);

  if (error) {
    console.error("[v0] reviewCreatorApplication failed", error.code, error.message);
    return failure("We could not update that application. Please try again.");
  }

  await admin.from("notifications").insert({
    user_id: creator.user_id as string,
    title:
      parsed.data.decision === "approved"
        ? "Your creator profile is approved"
        : "Your creator profile needs changes",
    body:
      parsed.data.decision === "approved"
        ? "You can now publish your services on Craftsy."
        : "Review your profile details, then reply to support to request another review.",
    link: "/creator/profile",
    type: "creator",
  });

  revalidateAdminSurfaces([
    `/creators/${parsed.data.creatorId}`,
    "/become-a-creator",
    "/creator/dashboard",
  ]);
  return success();
}

const serviceModerationSchema = z.object({
  serviceId: idSchema,
  status: z.enum(["published", "paused", "flagged"]),
});

export async function moderateService(input: {
  serviceId: string;
  status: "published" | "paused" | "flagged";
}): Promise<ActionResult> {
  const parsed = serviceModerationSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const context = await getAdmin();
  if (!context.ok) return failure(context.error);
  const { admin } = context;

  const { data: updated, error } = await admin
    .from("services")
    .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.serviceId)
    .select("id");

  if (error || !updated?.length) {
    console.error("[v0] moderateService failed", error?.code, error?.message);
    return failure("We could not update that service. Please try again.");
  }

  revalidateAdminSurfaces([`/services/${parsed.data.serviceId}`, "/services"]);
  return success();
}

export async function deleteServiceAsAdmin(serviceId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(serviceId);
  if (!id.success) return failure("Invalid service.");

  const context = await getAdmin();
  if (!context.ok) return failure(context.error);
  const { admin } = context;

  const { count } = await admin
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("service_id", id.data);

  if ((count ?? 0) > 0) {
    return failure("This service has orders and can't be deleted. Flag or pause it instead.");
  }

  const { error } = await admin.from("services").delete().eq("id", id.data);
  if (error) {
    console.error("[v0] deleteServiceAsAdmin failed", error.code, error.message);
    return failure("We could not delete that service. Please try again.");
  }

  revalidateAdminSurfaces(["/services", `/services/${id.data}`]);
  return success();
}

const reviewModerationSchema = z.object({
  reviewId: idSchema,
  hidden: z.boolean(),
});

export async function setReviewHidden(input: {
  reviewId: string;
  hidden: boolean;
}): Promise<ActionResult> {
  const parsed = reviewModerationSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const context = await getAdmin();
  if (!context.ok) return failure(context.error);
  const { admin } = context;

  const { data: updated, error } = await admin
    .from("reviews")
    .update({ is_hidden: parsed.data.hidden, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.reviewId)
    .select("id");

  if (error || !updated?.length) {
    return failure("We could not update that review. Please try again.");
  }

  revalidateAdminSurfaces(["/creators", "/services"]);
  return success();
}

export async function deleteReview(reviewId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(reviewId);
  if (!id.success) return failure("Invalid review.");

  const context = await getAdmin();
  if (!context.ok) return failure(context.error);
  const { admin } = context;

  const { error } = await admin.from("reviews").delete().eq("id", id.data);
  if (error) {
    console.error("[v0] deleteReview failed", error.code, error.message);
    return failure("We could not delete that review. Please try again.");
  }

  revalidateAdminSurfaces(["/creators", "/services"]);
  return success();
}
