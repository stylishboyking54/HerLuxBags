import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/adminAuth";

/**
 * Exchanges a normal Supabase Auth access token (from Email or Google sign-in)
 * for an HttpOnly admin session cookie ONLY if the user's `admin_profiles` row
 * has `role = 'admin'` and `is_active = true`.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const accessToken =
      typeof body.accessToken === "string" ? body.accessToken.trim() : "";

    if (!accessToken) {
      return NextResponse.json({ isAdmin: false });
    }

    const verified = await verifyAdminToken(accessToken);
    if (!verified) {
      return NextResponse.json({ isAdmin: false });
    }

    const response = NextResponse.json({
      isAdmin: true,
      admin: {
        id: verified.admin.id,
        name: verified.admin.name,
        email: verified.admin.email,
        role: verified.admin.role,
      },
    });

    response.cookies.set(ADMIN_COOKIE_NAME, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch {
    return NextResponse.json({ isAdmin: false });
  }
}
