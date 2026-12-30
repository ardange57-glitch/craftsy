export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

export const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "";
export const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET ?? "";
export const razorpayWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";

export const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

/**
 * The public catalog falls back to bundled demo data until Supabase is wired up.
 * Anything that needs real accounts (auth, orders, uploads) requires these vars.
 */
export function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

export function hasServiceRole() {
  return Boolean(supabaseUrl && supabaseServiceRoleKey);
}

export function isRazorpayConfigured() {
  return Boolean(razorpayKeyId && razorpayKeySecret);
}

export const SETUP_ENV_NAMES =
  "NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY";
