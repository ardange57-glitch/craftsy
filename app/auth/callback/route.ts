import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/action-utils";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/dashboard");

  if (!code || !isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/auth/error?reason=missing_code", origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("[v0] auth callback exchange failed", error.status, error.code);
    return NextResponse.redirect(new URL("/auth/error?reason=exchange_failed", origin));
  }

  return NextResponse.redirect(new URL(next, origin));
}
