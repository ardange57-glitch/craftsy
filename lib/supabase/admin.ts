import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { hasServiceRole, supabaseServiceRoleKey, supabaseUrl } from "@/lib/env";

/**
 * Service-role client. Bypasses RLS — only call it from server code after
 * authorizing the caller (e.g. requireAdmin / verified payment signature).
 */
export function createAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createAdminClient must never run in the browser");
  }
  if (!hasServiceRole()) return null;

  return createSupabaseClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
