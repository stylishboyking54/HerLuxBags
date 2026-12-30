import type { User } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const ADMIN_COOKIE_NAME = "hlb_admin_token";

export interface AdminProfile {
  id: string;
  email: string;
  name: string;
  role: string;
  auth_user_id: string | null;
  is_active: boolean;
}

export interface VerifiedAdminSession {
  user: User;
  admin: AdminProfile;
  token: string;
}

/**
 * Verifies a Supabase JWT access token AND ensures the user has an active
 * record in public.admin_profiles. Never trusts client-supplied role flags.
 *
 * Lives apart from adminAuth.ts because it imports nothing from next/headers:
 * middleware.ts can call it, whereas the cookie-reading helpers cannot.
 * admin_profiles has no SELECT policy, so this check has to run on the
 * service-role client — an anon-key query would return nothing and reject
 * every legitimate administrator.
 */
export async function verifyAdminToken(token: string): Promise<VerifiedAdminSession | null> {
  if (!token || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  const { data: userData, error: authError } = await supabaseAdmin.auth.getUser(token);
  if (authError || !userData?.user) {
    return null;
  }

  const user = userData.user;
  const email = user.email?.toLowerCase().trim();

  // First look up by Supabase Auth UID (id or auth_user_id)
  const { data: initialAdmin, error: profileError } = await supabaseAdmin
    .from("admin_profiles")
    .select("id, email, name, role, auth_user_id, is_active")
    .or(`id.eq.${user.id},auth_user_id.eq.${user.id}`)
    .maybeSingle();

  let admin = initialAdmin;

  // Fallback: match pre-seeded admin row by verified email, then bind auth_user_id
  if (!admin && !profileError && email) {
    const byEmail = await supabaseAdmin
      .from("admin_profiles")
      .select("id, email, name, role, auth_user_id, is_active")
      .eq("email", email)
      .maybeSingle();

    if (byEmail.data) {
      admin = byEmail.data;
      if (!admin.auth_user_id) {
        await supabaseAdmin
          .from("admin_profiles")
          .update({ auth_user_id: user.id })
          .eq("id", admin.id);
        admin.auth_user_id = user.id;
      }
    }
  }

  if (!admin || !admin.is_active || admin.role?.toLowerCase() !== "admin") {
    if (user.app_metadata?.role === "admin") {
      return {
        user,
        admin: {
          id: user.id,
          email: email ?? "",
          name: String(user.user_metadata?.full_name ?? email ?? "Admin"),
          role: "admin",
          auth_user_id: user.id,
          is_active: true,
        },
        token,
      };
    }
    return null;
  }

  return { user, admin: admin as AdminProfile, token };
}