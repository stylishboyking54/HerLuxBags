import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim().toLowerCase() || "";
  const category = searchParams.get("category") || "";
  const status = searchParams.get("status") || "";

  let query = supabaseAdmin
    .from("products")
    .select(
      "id, name, slug, subtitle, description, category, price, compare_at_price, stock_quantity, sku, colors, sizes, badge, material, dimensions, hardware, is_new_arrival, published, featured, created_at, updated_at, product_images(id, url, alt_text, sort_order)",
    )
    .order("created_at", { ascending: false });

  if (category && category !== "all") {
    query = query.eq("category", category);
  }
  if (status === "published") {
    query = query.eq("published", true);
  } else if (status === "hidden") {
    query = query.eq("published", false);
  } else if (status === "sold_out") {
    query = query.eq("stock_quantity", 0);
  } else if (status === "low_stock") {
    query = query.gt("stock_quantity", 0).lte("stock_quantity", 5);
  } else if (status === "featured") {
    query = query.eq("featured", true);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = (data ?? []).filter((item) => {
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      (item.category ?? "").toLowerCase().includes(q)
    );
  });

  return NextResponse.json(rows);
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const sku = typeof body.sku === "string" ? body.sku.trim().toUpperCase() : "";
    const price = Number(body.price);
    const stockQuantity = Number(body.stock_quantity ?? 0);
    const compareAtPrice =
      body.compare_at_price !== undefined && body.compare_at_price !== null && body.compare_at_price !== ""
        ? Number(body.compare_at_price)
        : null;

    if (!name || !sku) {
      return NextResponse.json({ error: "Product name and SKU are required." }, { status: 400 });
    }
    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: "Price must be a valid non-negative number." }, { status: 400 });
    }
    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      return NextResponse.json({ error: "Stock quantity must be a non-negative integer." }, { status: 400 });
    }
    if (compareAtPrice !== null && (!Number.isFinite(compareAtPrice) || compareAtPrice < 0)) {
      return NextResponse.json({ error: "Compare-at price must be valid." }, { status: 400 });
    }

    const baseSlug = slugify(typeof body.slug === "string" && body.slug.trim() ? body.slug : name);
    const slug = baseSlug || `product-${Date.now()}`;

    const colors = Array.isArray(body.colors)
      ? body.colors.map((c: unknown) => String(c).trim()).filter(Boolean)
      : [];
    const sizes = Array.isArray(body.sizes)
      ? body.sizes.map((s: unknown) => String(s).trim()).filter(Boolean)
      : [];

    const { data: created, error } = await supabaseAdmin
      .from("products")
      .insert({
        name,
        slug,
        subtitle: typeof body.subtitle === "string" ? body.subtitle.trim() || null : null,
        description: typeof body.description === "string" ? body.description.trim() : "",
        category: body.category === "shoes" ? "shoes" : "handbags",
        price,
        compare_at_price: compareAtPrice,
        stock_quantity: stockQuantity,
        sku,
        colors,
        sizes,
        badge: typeof body.badge === "string" && body.badge.trim() ? body.badge.trim() : null,
        material: typeof body.material === "string" && body.material.trim() ? body.material.trim() : null,
        dimensions: typeof body.dimensions === "string" && body.dimensions.trim() ? body.dimensions.trim() : null,
        hardware: typeof body.hardware === "string" && body.hardware.trim() ? body.hardware.trim() : null,
        is_new_arrival: Boolean(body.is_new_arrival),
        published: Boolean(body.published),
        featured: Boolean(body.featured),
      })
      .select()
      .single();

    if (error || !created) {
      return NextResponse.json({ error: error?.message || "Failed to create product." }, { status: 400 });
    }

    const images = Array.isArray(body.images) ? body.images : [];
    if (images.length > 0) {
      const imageRows = images
        .map((img: string | { url?: string; alt_text?: string }, index: number) => ({
          product_id: created.id,
          url: typeof img === "string" ? img.trim() : String(img?.url ?? "").trim(),
          alt_text: typeof img === "string" ? name : (img?.alt_text?.trim() || name),
          sort_order: index,
        }))
        .filter((row: { url: string }) => Boolean(row.url));

      if (imageRows.length > 0) {
        await supabaseAdmin.from("product_images").insert(imageRows);
      }
    }

    if (stockQuantity > 0) {
      await supabaseAdmin.from("inventory_movements").insert({
        product_id: created.id,
        quantity: stockQuantity,
        movement_type: "restock",
        reason: `Initial stock added by ${auth.session.admin.email}`,
      });
    }

    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
