export const STORAGE_BUCKETS = {
  avatars: "avatars",
  serviceMedia: "service-media",
  portfolios: "portfolios",
  orderFiles: "order-files",
} as const;

export type StorageBucket = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

type BucketRule = {
  maxBytes: number;
  mimeTypes: string[];
  label: string;
};

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const DOCUMENT_TYPES = [
  ...IMAGE_TYPES,
  ...VIDEO_TYPES,
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
  "application/octet-stream",
];

export const BUCKET_RULES: Record<StorageBucket, BucketRule> = {
  avatars: {
    maxBytes: 2 * 1024 * 1024,
    mimeTypes: IMAGE_TYPES,
    label: "PNG, JPG, WEBP or GIF up to 2 MB",
  },
  "service-media": {
    maxBytes: 5 * 1024 * 1024,
    mimeTypes: IMAGE_TYPES,
    label: "PNG, JPG, WEBP or GIF up to 5 MB",
  },
  portfolios: {
    maxBytes: 25 * 1024 * 1024,
    mimeTypes: [...IMAGE_TYPES, ...VIDEO_TYPES],
    label: "Images up to 5 MB or MP4/WEBM videos up to 25 MB",
  },
  "order-files": {
    maxBytes: 25 * 1024 * 1024,
    mimeTypes: DOCUMENT_TYPES,
    label: "Images, PDF, ZIP or video up to 25 MB",
  },
};

export function validateFileForBucket(bucket: StorageBucket, file: File) {
  const rule = BUCKET_RULES[bucket];
  if (!rule.mimeTypes.includes(file.type)) {
    return { ok: false as const, error: `Unsupported file type. Allowed: ${rule.label}.` };
  }
  if (file.size <= 0) {
    return { ok: false as const, error: "The selected file is empty." };
  }
  if (file.size > rule.maxBytes) {
    return { ok: false as const, error: `File is too large. Allowed: ${rule.label}.` };
  }
  return { ok: true as const };
}

export function sanitizeFileName(name: string) {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const cleaned = base
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+/, "")
    .slice(0, 80);
  return cleaned || "file";
}

/** Storage RLS requires the first folder segment to be the uploader's user id. */
export function buildStoragePath(userId: string, fileName: string) {
  const safe = sanitizeFileName(fileName);
  const random = Math.random().toString(36).slice(2, 10);
  return `${userId}/${Date.now()}-${random}-${safe}`;
}

export function isOwnedStoragePath(userId: string, path: string) {
  return path.startsWith(`${userId}/`) && !path.includes("..") && path.length < 512;
}

export function publicStorageUrl(bucket: StorageBucket, path: string) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path) || path.startsWith("/")) return path;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) return null;
  return `${base.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${path}`;
}
