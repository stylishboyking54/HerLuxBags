import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const ALLOWED_ORDER_STATUSES = new Set([
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "completed",
  "cancelled",
]);

const ALLOWED_PAYMENT_STATUSES = new Set(["unpaid", "paid", "refunded"]);

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || "";
  const q = searchParams.get("q")?.trim().toLowerCase() || "";

  let query = supabaseAdmin
    .from("orders")
    .select(
      "id, order_reference, customer_name, whatsapp_number, delivery_address, city, region, delivery_method, delivery_instructions, subtotal_amount, delivery_fee, total_amount, status, payment_status, whatsapp_message, created_at, updated_at, order_items(id, product_id, product_name, sku, selected_color, selected_size, quantity, unit_price, total_price)",
    )
    .order("created_at", { ascending: false });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const filtered = (data ?? []).filter((order) => {
    if (!q) return true;
    return (
      (order.order_reference ?? "").toLowerCase().includes(q) ||
      (order.customer_name ?? "").toLowerCase().includes(q) ||
      (order.whatsapp_number ?? "").toLowerCase().includes(q) ||
      (order.city ?? "").toLowerCase().includes(q)
    );
  });

  return NextResponse.json(filtered);
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    if (!id) {
      return NextResponse.json({ error: "Order id is required." }, { status: 400 });
    }

    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("orders")
      .select("id, status, order_reference, order_items(product_id, product_name, quantity)")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const updates: Record<string, unknown> = {
      admin_id: auth.session.admin.id,
      updated_at: new Date().toISOString(),
    };

    if (typeof body.status === "string") {
      if (!ALLOWED_ORDER_STATUSES.has(body.status)) {
        return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
      }
      updates.status = body.status;
    }

    if (typeof body.payment_status === "string") {
      if (!ALLOWED_PAYMENT_STATUSES.has(body.payment_status)) {
        return NextResponse.json({ error: "Invalid payment status." }, { status: 400 });
      }
      updates.payment_status = body.payment_status;
    }

    // Optional explicit stock deduction when confirming a pending order
    if (body.deductStock === true && existing.status === "pending") {
      const items = (existing.order_items ?? []) as {
        product_id: string;
        product_name: string;
        quantity: number;
      }[];

      for (const item of items) {
        const { data: prod } = await supabaseAdmin
          .from("products")
          .select("id, stock_quantity")
          .eq("id", item.product_id)
          .single();

        if (!prod || prod.stock_quantity < item.quantity) {
          return NextResponse.json(
            {
              error: `Insufficient stock to fulfill "${item.product_name}". Available: ${prod?.stock_quantity ?? 0}, needed: ${item.quantity}.`,
            },
            { status: 400 },
          );
        }
      }

      for (const item of items) {
        const { data: prod } = await supabaseAdmin
          .from("products")
          .select("id, stock_quantity")
          .eq("id", item.product_id)
          .single();

        if (prod) {
          await supabaseAdmin
            .from("products")
            .update({
              stock_quantity: Math.max(0, prod.stock_quantity - item.quantity),
              updated_at: new Date().toISOString(),
            })
            .eq("id", prod.id);

          await supabaseAdmin.from("inventory_movements").insert({
            product_id: prod.id,
            quantity: -item.quantity,
            movement_type: "sale",
            reason: `Fulfilled order ${existing.order_reference || existing.id} (${auth.session.admin.email})`,
          });
        }
      }
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from("orders")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (updateError || !updated) {
      return NextResponse.json({ error: updateError?.message || "Update failed." }, { status: 400 });
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
