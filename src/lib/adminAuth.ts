import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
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

  if (!admin || !admin.is_active) {
    return null;
  }

  return { user, admin: admin as AdminProfile, token };
}

/**
 * Reads the current admin session from HttpOnly cookies for Server Components.
 */
export async function getAdminSession(): Promise<VerifiedAdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

/**
 * Enforces admin authentication inside Server Components (/admin/*).
 * Redirects unauthorized callers to /admin/login.
 */
export async function requireAdminPage(): Promise<VerifiedAdminSession> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  return session;
}

/**
 * Enforces admin authentication on /api/admin/* route handlers.
 * Checks both the HttpOnly cookie and optional Bearer token header.
 */
export async function requireAdminApi(
  request: NextRequest,
): Promise<{ session: VerifiedAdminSession; response?: never } | { session?: never; response: NextResponse }> {
  const cookieToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : undefined;
  const token = cookieToken || bearerToken;

  if (!token) {
    return {
      response: NextResponse.json(
        { error: "Authentication required. Please sign in as an administrator." },
        { status: 401 },
      ),
    };
  }

  const session = await verifyAdminToken(token);
  if (!session) {
    return {
      response: NextResponse.json(
        { error: "Forbidden. Administrator privileges are required." },
        { status: 403 },
      ),
    };
  }

  return { session };
}
