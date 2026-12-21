import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  verifyAdminToken,
  type AdminProfile,
  type VerifiedAdminSession,
} from "@/lib/adminGuard";

export { ADMIN_COOKIE_NAME, verifyAdminToken };
export type { AdminProfile, VerifiedAdminSession };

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
