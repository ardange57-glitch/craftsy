"use server";

import { revalidatePath } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { failure, success, successWith, validationFailure } from "@/lib/action-utils";
import { getViewer } from "@/lib/auth";
import { MAX_PORTFOLIO_ITEMS } from "@/lib/constants";
import { supabaseUrl } from "@/lib/env";
import { isOwnedStoragePath, type StorageBucket } from "@/lib/storage/config";
import type { ActionResult } from "@/lib/types";
import {
  creatorProfileSchema,
  portfolioItemSchema,
  serviceSchema,
  type CreatorProfileInput,
  type PortfolioItemInput,
  type ServiceInput,
} from "@/lib/validation";

const idSchema = z.string().trim().min(1).max(64);

function publicStoragePrefix(bucket: StorageBucket) {
  return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/`;
}

function isAllowedMediaUrl(value: string, bucket: StorageBucket, userId: string) {
  if (!value) return true;
  if (value.startsWith("/images/") && !value.includes("..")) return true;
  const prefix = publicStoragePrefix(bucket);
  if (value.startsWith(prefix)) {
    return isOwnedStoragePath(userId, value.slice(prefix.length));
  }
  return false;
}

async function removeOwnedStorageUrls(
  supabase: SupabaseClient,
  bucket: StorageBucket,
  urls: string[],
  userId: string,
) {
  const prefix = publicStoragePrefix(bucket);
  const paths = urls
    .filter((url) => url.startsWith(prefix))
    .map((url) => url.slice(prefix.length))
    .filter((path) => isOwnedStoragePath(userId, path));
  if (paths.length > 0) {
    await supabase.storage.from(bucket).remove(paths);
  }
}

function revalidateCreatorSurfaces(serviceId?: string) {
  revalidatePath("/creator/dashboard");
  revalidatePath("/creator/services");
  revalidatePath("/creator/profile");
  revalidatePath("/creator/portfolio");
  revalidatePath("/services");
  revalidatePath("/");
  if (serviceId) {
    revalidatePath(`/creator/services/${serviceId}/edit`);
    revalidatePath(`/services/${serviceId}`);
  }
}

export async function becomeCreator(input: CreatorProfileInput): Promise<ActionResult> {
  const parsed = creatorProfileSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to become a creator.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");
  if (viewer.creator) return failure("You already have a creator profile.");

  const { error } = await viewer.supabase.from("creator_profiles").insert({
    user_id: viewer.user.id,
    headline: parsed.data.headline,
    bio: parsed.data.bio,
    skills: parsed.data.skills,
    city: parsed.data.city,
    status: "pending",
  });

  if (error) {
    if (error.code === "23505") return failure("You already have a creator profile.");
    console.error("[v0] becomeCreator failed", error.code, error.message);
    return failure("We could not create your creator profile. Please try again.");
  }

  revalidatePath("/become-a-creator");
  revalidatePath("/creator", "layout");
  revalidatePath("/dashboard", "layout");
  return success();
}

export async function updateCreatorProfile(input: CreatorProfileInput): Promise<ActionResult> {
  const parsed = creatorProfileSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to update your creator profile.");
  if (!viewer.creator) return failure("Create a creator profile first.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const { error } = await viewer.supabase
    .from("creator_profiles")
    .update({
      headline: parsed.data.headline,
      bio: parsed.data.bio,
      skills: parsed.data.skills,
      city: parsed.data.city,
      updated_at: new Date().toISOString(),
    })
    .eq("id", viewer.creator.id);

  if (error) {
    console.error("[v0] updateCreatorProfile failed", error.code, error.message);
    return failure("We could not save your creator profile. Please try again.");
  }

  revalidatePath("/creator/profile");
  revalidatePath(`/creators/${viewer.creator.id}`);
  revalidatePath("/creators");
  return success();
}

async function saveService(
  mode: "create" | "update",
  input: ServiceInput,
  serviceId?: string,
): Promise<ActionResult<{ serviceId: string }>> {
  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to manage services.");
  if (!viewer.creator) return failure("Create a creator profile before adding services.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  const { supabase, user } = viewer;
  const creator = viewer.creator;
  const data = parsed.data;

  const thumbnailUrl = data.thumbnailUrl ?? "";
  const galleryUrls = data.galleryUrls ?? [];
  if (!isAllowedMediaUrl(thumbnailUrl, "service-media", user.id)) {
    return failure("Upload a thumbnail through the image picker so it belongs to your account.");
  }
  if (galleryUrls.some((url) => !isAllowedMediaUrl(url, "service-media", user.id))) {
    return failure("Gallery images must be uploaded through the image picker.");
  }

  const { data: category } = await supabase
    .from("categories")
    .select("id")
    .eq("id", data.categoryId)
    .maybeSingle();
  if (!category) return failure("Choose a category from the list.");

  const serviceRow = {
    creator_id: creator.id,
    category_id: data.categoryId,
    title: data.title,
    description: data.description,
    tags: data.tags,
    thumbnail_url: thumbnailUrl || null,
    gallery_urls: galleryUrls,
    updated_at: new Date().toISOString(),
  };

  let savedId = serviceId ?? "";

  if (mode === "create") {
    const { data: created, error } = await supabase
      .from("services")
      .insert({ ...serviceRow, status: "draft" })
      .select("id")
      .single();
    if (error || !created) {
      console.error("[v0] createService failed", error?.code, error?.message);
      return failure("We could not save this service. Please try again.");
    }
    savedId = created.id as string;
  } else {
    const id = idSchema.safeParse(serviceId);
    if (!id.success) return failure("Invalid service.");
    const { data: updated, error } = await supabase
      .from("services")
      .update(serviceRow)
      .eq("id", id.data)
      .eq("creator_id", creator.id)
      .select("id");
    if (error || !updated?.length) {
      console.error("[v0] updateService failed", error?.code, error?.message);
      return failure("We could not save this service. It may have been removed.");
    }
    savedId = id.data;
  }

  const packageRows = (["basic", "standard", "premium"] as const).map((tier) => ({
    service_id: savedId,
    tier,
    name: data.packages[tier].name,
    description: data.packages[tier].description,
    price_inr: data.packages[tier].priceInr,
    delivery_days: data.packages[tier].deliveryDays,
    revisions: data.packages[tier].revisions,
    features: data.packages[tier].features,
    updated_at: new Date().toISOString(),
  }));

  const { error: packageError } = await supabase
    .from("service_packages")
    .upsert(packageRows, { onConflict: "service_id,tier" });

  if (packageError) {
    console.error("[v0] save packages failed", packageError.code, packageError.message);
    if (mode === "create") {
      await supabase.from("services").delete().eq("id", savedId).eq("creator_id", creator.id);
    }
    return failure("We could not save the packages. Check the prices and try again.");
  }

  revalidateCreatorSurfaces(savedId);
  revalidatePath(`/creators/${creator.id}`);
  return successWith({ serviceId: savedId });
}

export async function createService(input: ServiceInput) {
  return saveService("create", input);
}

export async function updateService(serviceId: string, input: ServiceInput) {
  return saveService("update", input, serviceId);
}

export async function setServiceStatus(
  serviceId: string,
  action: "publish" | "pause" | "draft",
): Promise<ActionResult> {
  const id = idSchema.safeParse(serviceId);
  if (!id.success) return failure("Invalid service.");
  if (!["publish", "pause", "draft"].includes(action)) return failure("Unknown action.");

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to manage services.");
  if (!viewer.creator) return failure("Create a creator profile first.");

  const { data: service } = await viewer.supabase
    .from("services")
    .select("id, status")
    .eq("id", id.data)
    .eq("creator_id", viewer.creator.id)
    .maybeSingle();

  if (!service) return failure("Service not found.");
  if (service.status === "flagged") {
    return failure("This service was flagged by our team. Contact support before republishing it.");
  }

  if (action === "publish" && viewer.creator.status !== "approved") {
    return failure(
      "Your creator profile is still under review. You can publish once it is approved.",
    );
  }

  if (action === "publish") {
    const { count } = await viewer.supabase
      .from("service_packages")
      .select("id", { count: "exact", head: true })
      .eq("service_id", id.data);
    if ((count ?? 0) < 3) {
      return failure("Add all three packages before publishing this service.");
    }
  }

  const nextStatus =
    action === "publish" ? "published" : action === "pause" ? "paused" : "draft";

  const { data: updated, error } = await viewer.supabase
    .from("services")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", id.data)
    .eq("creator_id", viewer.creator.id)
    .select("id");

  if (error || !updated?.length) {
    console.error("[v0] setServiceStatus failed", error?.code, error?.message);
    return failure("We could not update this service. Please try again.");
  }

  revalidateCreatorSurfaces(id.data);
  revalidatePath(`/creators/${viewer.creator.id}`);
  return success();
}

export async function deleteService(serviceId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(serviceId);
  if (!id.success) return failure("Invalid service.");

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to manage services.");
  if (!viewer.creator) return failure("Create a creator profile first.");

  const { data: service } = await viewer.supabase
    .from("services")
    .select("id, thumbnail_url, gallery_urls")
    .eq("id", id.data)
    .eq("creator_id", viewer.creator.id)
    .maybeSingle();
  if (!service) return failure("Service not found.");

  const { count } = await viewer.supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("service_id", id.data);

  if ((count ?? 0) > 0) {
    return failure("This service has orders and can't be deleted. Pause it instead.");
  }

  const { error } = await viewer.supabase
    .from("services")
    .delete()
    .eq("id", id.data)
    .eq("creator_id", viewer.creator.id);

  if (error) {
    console.error("[v0] deleteService failed", error.code, error.message);
    return failure("We could not delete this service. Please try again.");
  }

  await removeOwnedStorageUrls(
    viewer.supabase,
    "service-media",
    [
      (service.thumbnail_url as string | null) ?? "",
      ...(((service.gallery_urls as string[] | null) ?? []) as string[]),
    ].filter(Boolean),
    viewer.user.id,
  );

  revalidateCreatorSurfaces(id.data);
  revalidatePath(`/creators/${viewer.creator.id}`);
  return success();
}

export async function addPortfolioItem(input: PortfolioItemInput): Promise<ActionResult> {
  const parsed = portfolioItemSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to manage your portfolio.");
  if (!viewer.creator) return failure("Create a creator profile first.");
  if (viewer.profile.isSuspended) return failure("Your account is suspended.");

  if (!isAllowedMediaUrl(parsed.data.mediaUrl, "portfolios", viewer.user.id)) {
    return failure("Upload portfolio media through the picker so it belongs to your account.");
  }

  const { count } = await viewer.supabase
    .from("portfolios")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", viewer.creator.id);

  if ((count ?? 0) >= MAX_PORTFOLIO_ITEMS) {
    return failure(`You can keep up to ${MAX_PORTFOLIO_ITEMS} portfolio items. Delete one to add another.`);
  }

  const { error } = await viewer.supabase.from("portfolios").insert({
    creator_id: viewer.creator.id,
    title: parsed.data.title,
    description: parsed.data.description || null,
    media_type: parsed.data.mediaType,
    media_url: parsed.data.mediaUrl,
    sort_order: count ?? 0,
  });

  if (error) {
    console.error("[v0] addPortfolioItem failed", error.code, error.message);
    return failure("We could not add that portfolio item. Please try again.");
  }

  revalidatePath("/creator/portfolio");
  revalidatePath(`/creators/${viewer.creator.id}`);
  return success();
}

export async function deletePortfolioItem(itemId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(itemId);
  if (!id.success) return failure("Invalid item.");

  const viewer = await getViewer();
  if (!viewer) return failure("Please sign in to manage your portfolio.");
  if (!viewer.creator) return failure("Create a creator profile first.");

  const { data: deleted, error } = await viewer.supabase
    .from("portfolios")
    .delete()
    .eq("id", id.data)
    .eq("creator_id", viewer.creator.id)
    .select("media_url");

  if (error || !deleted?.length) {
    return failure("We could not delete that item. Please try again.");
  }

  await removeOwnedStorageUrls(
    viewer.supabase,
    "portfolios",
    [(deleted[0].media_url as string | null) ?? ""],
    viewer.user.id,
  );

  revalidatePath("/creator/portfolio");
  revalidatePath(`/creators/${viewer.creator.id}`);
  return success();
}
