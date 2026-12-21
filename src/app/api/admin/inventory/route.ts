import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const ALLOWED_TYPES = new Set(["restock", "sale", "adjust", "return", "damage"]);

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  const [productsRes, movementsRes] = await Promise.all([
    supabaseAdmin
      .from("products")
      .select("id, name, sku, category, price, stock_quantity, reserved_quantity, published")
      .order("stock_quantity", { ascending: true }),
    supabaseAdmin
      .from("inventory_movements")
      .select("id, product_id, variant_id, quantity, movement_type, reason, created_at, products(name, sku)")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (productsRes.error) {
    return NextResponse.json({ error: productsRes.error.message }, { status: 500 });
  }
  if (movementsRes.error) {
    return NextResponse.json({ error: movementsRes.error.message }, { status: 500 });
  }

  return NextResponse.json({
    products: productsRes.data ?? [],
    movements: movementsRes.data ?? [],
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const productId = typeof body.product_id === "string" ? body.product_id : "";
    const movementType = typeof body.movement_type === "string" ? body.movement_type : "adjust";
    const quantityDelta = Number(body.quantity);
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";

    if (!productId) {
      return NextResponse.json({ error: "Product is required." }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(movementType)) {
      return NextResponse.json({ error: "Invalid movement type." }, { status: 400 });
    }
    if (!Number.isInteger(quantityDelta) || quantityDelta === 0) {
      return NextResponse.json(
        { error: "Quantity change must be a non-zero integer." },
        { status: 400 },
      );
    }

    const { data: product, error: prodError } = await supabaseAdmin
      .from("products")
      .select("id, name, stock_quantity")
      .eq("id", productId)
      .single();

    if (prodError || !product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const nextStock = product.stock_quantity + quantityDelta;
    if (nextStock < 0) {
      return NextResponse.json(
        {
          error: `Stock cannot become negative. Current stock for ${product.name} is ${product.stock_quantity}.`,
        },
        { status: 400 },
      );
    }

    const { error: updateError } = await supabaseAdmin
      .from("products")
      .update({
        stock_quantity: nextStock,
        updated_at: new Date().toISOString(),
      })
      .eq("id", productId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    const { data: movement, error: movError } = await supabaseAdmin
      .from("inventory_movements")
      .insert({
        product_id: productId,
        quantity: quantityDelta,
        movement_type: movementType,
        reason: reason || `${movementType} by ${auth.session.admin.email}`,
      })
      .select()
      .single();

    if (movError) {
      return NextResponse.json({ error: movError.message }, { status: 500 });
    }

    return NextResponse.json({ movement, stock_quantity: nextStock }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
