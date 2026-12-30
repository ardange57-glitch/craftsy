"use server";

import { revalidatePath } from "next/cache";
import { failure, success, validationFailure } from "@/lib/action-utils";
import { getViewer } from "@/lib/auth";
import { supabaseUrl } from "@/lib/env";
import { isOwnedStoragePath } from "@/lib/storage/config";
import type { ActionResult } from "@/lib/types";
import { profileSchema, type ProfileInput } from "@/lib/validation";

function isAllowedAvatar(value: string, userId: string) {
  if (!value) return true;
  if (value.startsWith("/images/") && !value.includes("..")) return true;
  const prefix = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/avatars/`;
  if (value.startsWith(prefix)) {
    const path = value.slice(prefix.length);
    return isOwnedStoragePath(userId, path);
  }
  return false;
}

export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to update your profile.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const avatarUrl = parsed.data.avatarUrl ?? "";
  if (!isAllowedAvatar(avatarUrl, viewer.user.id)) {
    return failure("Upload your photo through the avatar picker so it belongs to your account.");
  }

  const { error } = await viewer.supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone || null,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", viewer.user.id);

  if (error) {
    console.error("[v0] updateProfile failed", error.code, error.message);
    return failure("We could not save your profile. Please try again.");
  }

  revalidatePath("/dashboard/profile");
  revalidatePath("/dashboard", "layout");
  revalidatePath("/creator/profile");
  return success();
}

export async function markNotificationsRead(): Promise<ActionResult> {
  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to continue.");

  const { error } = await viewer.supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", viewer.user.id)
    .is("read_at", null);

  if (error) {
    console.error("[v0] markNotificationsRead failed", error.code);
    return failure("Could not update notifications.");
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath("/creator", "layout");
  return success();
}
