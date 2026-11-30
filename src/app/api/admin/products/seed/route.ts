import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { DEMO_PRODUCTS } from "@/data/homepage";
import { requireAdminApi } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  const inserted: string[] = [];

  for (const item of DEMO_PRODUCTS) {
    const sku = item.id.toUpperCase();
    const { data: existing } = await supabaseAdmin
      .from("products")
      .select("id")
      .or(`sku.eq.${sku},slug.eq.${item.slug}`)
      .maybeSingle();

    if (existing) continue;

    const { data: created, error } = await supabaseAdmin
      .from("products")
      .insert({
        name: item.name,
        slug: item.slug,
        subtitle: item.subtitle,
        description: item.description,
        category: item.category,
        price: item.price,
        compare_at_price: item.compareAtPrice ?? null,
        stock_quantity: item.badge === "Low stock" ? 3 : 12,
        sku,
        colors: item.colorOptions,
        sizes: item.category === "shoes" ? ["EU 37", "EU 38", "EU 39", "EU 40", "EU 41", "EU 42"] : [],
        badge: item.badge ?? null,
        material: item.material ?? null,
        dimensions: item.dimensions ?? null,
        hardware: item.hardware ?? null,
        is_new_arrival: Boolean(item.isNewArrival),
        published: true,
        featured: Boolean(item.featured),
      })
      .select("id")
      .single();

    if (!error && created) {
      await supabaseAdmin.from("product_images").insert({
        product_id: created.id,
        url: item.imageSrc,
        alt_text: item.imageAlt,
        sort_order: 0,
      });

      await supabaseAdmin.from("inventory_movements").insert({
        product_id: created.id,
        quantity: item.badge === "Low stock" ? 3 : 12,
        movement_type: "restock",
        reason: `Initial catalog import by ${auth.session.admin.email}`,
      });

      inserted.push(item.name);
    }
  }

  return NextResponse.json({
    success: true,
    importedCount: inserted.length,
    imported: inserted,
  });
}
