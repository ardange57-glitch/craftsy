"use client";

import { createClient } from "@/lib/supabase/client";
import {
  buildStoragePath,
  publicStorageUrl,
  validateFileForBucket,
  type StorageBucket,
} from "./config";

export type UploadResult = {
  ok: true;
  path: string;
  url: string | null;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
} | { ok: false; error: string };

/**
 * Validates, then uploads straight to Supabase Storage as the signed-in user.
 * Storage RLS enforces that the folder prefix matches the user's id.
 */
export async function uploadFile(
  bucket: StorageBucket,
  file: File,
  userId: string,
): Promise<UploadResult> {
  const validation = validateFileForBucket(bucket, file);
  if (!validation.ok) return validation;

  try {
    const supabase = createClient();
    const path = buildStoragePath(userId, file.name);
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });

    if (error) {
      return { ok: false, error: "Upload failed. Please try a smaller file and retry." };
    }

    return {
      ok: true,
      path,
      url: bucket === "order-files" ? null : publicStorageUrl(bucket, path),
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    };
  } catch {
    return {
      ok: false,
      error: "Uploads need Supabase to be connected. Add the Supabase environment variables and try again.",
    };
  }
}
