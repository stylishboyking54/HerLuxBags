import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  const { data, error } = await supabaseAdmin
    .from("business_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const siteName = typeof body.site_name === "string" ? body.site_name.trim() : "";

    if (!siteName) {
      return NextResponse.json({ error: "Business name is required." }, { status: 400 });
    }

    const meta = {
      whatsappNumber: String(body.whatsappNumber ?? "233000000000").replace(/[^0-9]/g, ""),
      boutiqueHours: String(body.boutiqueHours ?? "Tue – Sat, 10am – 7pm").trim(),
      standardDeliveryFee: Math.max(0, Number(body.standardDeliveryFee ?? 50) || 0),
      expressDeliveryFee: Math.max(0, Number(body.expressDeliveryFee ?? 100) || 0),
      freeDeliveryThreshold: Math.max(0, Number(body.freeDeliveryThreshold ?? 1500) || 0),
      lowStockThreshold: Math.max(1, Number(body.lowStockThreshold ?? 5) || 5),
    };

    const payload = {
      site_name: siteName,
      tagline: typeof body.tagline === "string" ? body.tagline.trim() : "Accra • Ghana",
      address: typeof body.address === "string" ? body.address.trim() : "",
      phone: typeof body.phone === "string" ? body.phone.trim() : "",
      email: typeof body.email === "string" ? body.email.trim() : "",
      currency: typeof body.currency === "string" && body.currency.trim() ? body.currency.trim().toUpperCase() : "GHS",
      meta,
      updated_at: new Date().toISOString(),
    };

    const { data: existing } = await supabaseAdmin
      .from("business_settings")
      .select("id")
      .limit(1)
      .maybeSingle();

    const query = existing?.id
      ? supabaseAdmin.from("business_settings").update(payload).eq("id", existing.id).select().single()
      : supabaseAdmin.from("business_settings").insert(payload).select().single();

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
