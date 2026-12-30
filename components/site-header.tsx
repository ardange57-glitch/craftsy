import { HeaderNav } from "@/components/header-nav";
import {
  getCurrentCreator,
  getCurrentProfile,
  isAdminProfile,
} from "@/lib/auth";
import type { HeaderUser } from "@/components/user-menu";

export async function SiteHeader() {
  const profile = await getCurrentProfile();
  let user: HeaderUser | null = null;

  if (profile && !profile.isSuspended) {
    const creator = await getCurrentCreator();
    user = {
      fullName: profile.fullName || "Craftsy user",
      email: profile.email,
      avatarUrl: profile.avatarUrl,
      isCreator: Boolean(creator),
      isAdmin: isAdminProfile(profile),
    };
  }

  return <HeaderNav user={user} />;
}
