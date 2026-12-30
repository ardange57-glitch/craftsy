import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { adminEmails, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type {
  CreatorProfileView,
  CreatorStatus,
  ProfileView,
  UserRole,
} from "@/lib/types";

type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  role: UserRole;
  is_suspended: boolean;
};

type CreatorRow = {
  id: string;
  user_id: string;
  headline: string;
  bio: string;
  skills: string[];
  city: string | null;
  status: CreatorStatus;
};

export function mapProfileRow(row: ProfileRow): ProfileView {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    avatarUrl: row.avatar_url,
    phone: row.phone,
    role: row.role,
    isSuspended: row.is_suspended,
  };
}

export function mapCreatorRow(row: CreatorRow): CreatorProfileView {
  return {
    id: row.id,
    userId: row.user_id,
    headline: row.headline,
    bio: row.bio,
    skills: row.skills ?? [],
    city: row.city,
    status: row.status,
  };
}

export const getSessionUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch {
    return null;
  }
});

export const getCurrentProfile = cache(async (): Promise<ProfileView | null> => {
  const user = await getSessionUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, email, full_name, avatar_url, phone, role, is_suspended")
    .eq("id", user.id)
    .maybeSingle();

  if (!data) return null;
  return mapProfileRow(data as ProfileRow);
});

export const getCurrentCreator = cache(
  async (): Promise<CreatorProfileView | null> => {
    const user = await getSessionUser();
    if (!user) return null;

    const supabase = await createClient();
    const { data } = await supabase
      .from("creator_profiles")
      .select("id, user_id, headline, bio, skills, city, status")
      .eq("user_id", user.id)
      .maybeSingle();

    return data ? mapCreatorRow(data as CreatorRow) : null;
  },
);

/** Server-verified admin check (database role, plus a bootstrap email list). */
export function isAdminProfile(profile: ProfileView | null, email?: string | null) {
  if (!profile || profile.isSuspended) return false;
  if (profile.role === "admin") return true;
  const normalized = (email ?? profile.email ?? "").toLowerCase();
  return Boolean(normalized && adminEmails.includes(normalized));
}

export type Viewer = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  user: User;
  profile: ProfileView;
  creator: CreatorProfileView | null;
  isAdmin: boolean;
  isCreator: boolean;
};

/**
 * Returns the signed-in viewer with their profile and creator profile, or null.
 * Used by server actions so they can fail closed with a friendly error.
 */
export async function getViewer(): Promise<Viewer | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profileRow }, { data: creatorRow }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, email, full_name, avatar_url, phone, role, is_suspended")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("creator_profiles")
      .select("id, user_id, headline, bio, skills, city, status")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (!profileRow) return null;
  const profile = mapProfileRow(profileRow as ProfileRow);
  const creator = creatorRow ? mapCreatorRow(creatorRow as CreatorRow) : null;

  return {
    supabase,
    user,
    profile,
    creator,
    isAdmin: isAdminProfile(profile, user.email),
    isCreator: Boolean(creator),
  };
}

export async function requireUser(nextPath = "/dashboard"): Promise<Viewer> {
  if (!isSupabaseConfigured()) {
    redirect(`/login?setup=required&next=${encodeURIComponent(nextPath)}`);
  }

  const viewer = await getViewer();
  if (!viewer) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }
  if (viewer.profile.isSuspended) {
    redirect("/suspended");
  }
  return viewer;
}

export async function requireCreator(): Promise<Viewer & { creator: CreatorProfileView }> {
  const viewer = await requireUser("/creator/dashboard");
  if (!viewer.creator) {
    redirect("/become-a-creator");
  }
  return viewer as Viewer & { creator: CreatorProfileView };
}

export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireUser("/admin");
  if (!viewer.isAdmin) {
    redirect("/dashboard?denied=admin");
  }
  return viewer;
}
