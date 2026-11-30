import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const { data, error } = await supabaseAdmin
    .from("products")
    .select(
      "id, name, slug, subtitle, description, category, price, compare_at_price, stock_quantity, sku, colors, sizes, badge, material, dimensions, hardware, is_new_arrival, published, featured, created_at, updated_at, product_images(id, url, alt_text, sort_order)",
    )
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  return NextResponse.json(data);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  const { id } = await context.params;

  try {
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("products")
      .select("id, stock_quantity, name")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const body = await request.json();
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.name === "string") {
      if (!body.name.trim()) {
        return NextResponse.json({ error: "Product name cannot be empty." }, { status: 400 });
      }
      updates.name = body.name.trim();
    }
    if (typeof body.slug === "string" && body.slug.trim()) {
      updates.slug = body.slug.trim().toLowerCase();
    }
    if (body.subtitle !== undefined) {
      updates.subtitle = typeof body.subtitle === "string" ? body.subtitle.trim() || null : null;
    }
    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (body.category === "handbags" || body.category === "shoes") {
      updates.category = body.category;
    }
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json({ error: "Price must be a valid non-negative number." }, { status: 400 });
      }
      updates.price = price;
    }
    if (body.compare_at_price !== undefined) {
      if (body.compare_at_price === null || body.compare_at_price === "") {
        updates.compare_at_price = null;
      } else {
        const cap = Number(body.compare_at_price);
        if (!Number.isFinite(cap) || cap < 0) {
          return NextResponse.json({ error: "Invalid compare-at price." }, { status: 400 });
        }
        updates.compare_at_price = cap;
      }
    }

    let stockDelta = 0;
    if (body.stock_quantity !== undefined) {
      const stock = Number(body.stock_quantity);
      if (!Number.isInteger(stock) || stock < 0) {
        return NextResponse.json({ error: "Stock quantity must be a non-negative integer." }, { status: 400 });
      }
      stockDelta = stock - existing.stock_quantity;
      updates.stock_quantity = stock;
    }

    if (typeof body.sku === "string" && body.sku.trim()) {
      updates.sku = body.sku.trim().toUpperCase();
    }
    if (Array.isArray(body.colors)) {
      updates.colors = body.colors.map((c: unknown) => String(c).trim()).filter(Boolean);
    }
    if (Array.isArray(body.sizes)) {
      updates.sizes = body.sizes.map((s: unknown) => String(s).trim()).filter(Boolean);
    }
    if (body.badge !== undefined) {
      updates.badge = typeof body.badge === "string" && body.badge.trim() ? body.badge.trim() : null;
    }
    if (body.material !== undefined) {
      updates.material = typeof body.material === "string" && body.material.trim() ? body.material.trim() : null;
    }
    if (body.dimensions !== undefined) {
      updates.dimensions = typeof body.dimensions === "string" && body.dimensions.trim() ? body.dimensions.trim() : null;
    }
    if (body.hardware !== undefined) {
      updates.hardware = typeof body.hardware === "string" && body.hardware.trim() ? body.hardware.trim() : null;
    }
    if (typeof body.is_new_arrival === "boolean") {
      updates.is_new_arrival = body.is_new_arrival;
    }
    if (typeof body.published === "boolean") {
      updates.published = body.published;
    }
    if (typeof body.featured === "boolean") {
      updates.featured = body.featured;
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from("products")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (updateError || !updated) {
      return NextResponse.json({ error: updateError?.message || "Update failed." }, { status: 400 });
    }

    if (Array.isArray(body.images)) {
      await supabaseAdmin.from("product_images").delete().eq("product_id", id);
      const imageRows = body.images
        .map((img: string | { url?: string; alt_text?: string }, index: number) => ({
          product_id: id,
          url: typeof img === "string" ? img.trim() : String(img?.url ?? "").trim(),
          alt_text: typeof img === "string" ? updated.name : (img?.alt_text?.trim() || updated.name),
          sort_order: index,
        }))
        .filter((row: { url: string }) => Boolean(row.url));

      if (imageRows.length > 0) {
        await supabaseAdmin.from("product_images").insert(imageRows);
      }
    }

    if (stockDelta !== 0) {
      await supabaseAdmin.from("inventory_movements").insert({
        product_id: id,
        quantity: stockDelta,
        movement_type: stockDelta > 0 ? "restock" : "adjust",
        reason:
          typeof body.stock_reason === "string" && body.stock_reason.trim()
            ? body.stock_reason.trim()
            : `Updated via product editor by ${auth.session.admin.email}`,
      });
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  const { id } = await context.params;
  const { error } = await supabaseAdmin.from("products").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      {
        error:
          error.message.includes("foreign key")
            ? "Cannot delete a product that is referenced by existing orders. Hide (unpublish) it instead."
            : error.message,
      },
      { status: 400 },
    );
  }

  return NextResponse.json({ success: true });
}
