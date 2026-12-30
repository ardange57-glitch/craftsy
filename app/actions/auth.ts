"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AuthError } from "@supabase/supabase-js";
import { failure, success, successWith, validationFailure } from "@/lib/action-utils";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import {
  signInSchema,
  signUpSchema,
  type SignInInput,
  type SignUpInput,
} from "@/lib/validation";

const SETUP_ERROR =
  "Accounts are not available yet. Connect Supabase and add its environment variables to enable sign up and login.";

function mapAuthError(error: AuthError) {
  const code = (error as { code?: string }).code ?? "";
  const message = error.message ?? "";
  const status = error.status ?? 0;

  if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) {
    return failure("Incorrect email or password. Check your details and try again.");
  }
  if (code === "email_not_confirmed" || /email not confirmed/i.test(message)) {
    return failure("Confirm your email first. We sent a verification link to your inbox.");
  }
  if (code === "user_already_exists" || /already registered/i.test(message)) {
    return failure("An account with this email already exists. Try signing in instead.");
  }
  if (status === 429 || /rate limit/i.test(message)) {
    return failure("Too many attempts. Please wait a minute and try again.");
  }
  if (code === "weak_password") {
    return failure("That password is too weak. Use at least 8 characters with a letter and a number.");
  }
  if (status >= 500 || status === 0) {
    return failure("Sign-in is temporarily unavailable. Please try again shortly.");
  }
  return failure("We could not complete that request. Please check your details and try again.");
}

function callbackUrl() {
  const devProxy = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL;
  if (devProxy) return devProxy;
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `${origin}/auth/callback`;
}

export async function signUp(input: SignUpInput) {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  if (!isSupabaseConfigured()) return failure(SETUP_ERROR);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: callbackUrl(),
      data: { full_name: parsed.data.fullName },
    },
  });

  if (error) {
    console.error("[v0] signUp error", error.status, (error as { code?: string }).code);
    return mapAuthError(error);
  }

  return successWith({ needsEmailConfirmation: !data.session });
}

export async function signIn(input: SignInInput) {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  if (!isSupabaseConfigured()) return failure(SETUP_ERROR);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    console.error("[v0] signIn error", error.status, (error as { code?: string }).code);
    return mapAuthError(error);
  }

  return success();
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/");
}
