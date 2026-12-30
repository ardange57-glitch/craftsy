import type { z } from "zod";
import { firstFieldError } from "./validation";
import type { ActionResult } from "./types";

export function failure(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

export function validationFailure(error: z.ZodError) {
  const { error: message, fieldErrors } = firstFieldError(error);
  return { ok: false as const, error: message, fieldErrors };
}

export function success(): ActionResult<undefined> {
  return { ok: true, data: undefined };
}

export function successWith<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

/** Only allow same-origin relative redirect targets. */
export function safeNextPath(value: string | null | undefined, fallback = "/dashboard") {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return fallback;
  }
  return value;
}
