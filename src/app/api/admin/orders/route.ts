import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

const FULFILLMENT_STATUSES = new Set([
  "confirmed",
  "processing",
  "ready_for_delivery",
  "shipped",
  "delivered",
]);

const ALLOWED_ORDER_STATUSES = new Set([
  "pending",
  "confirmed",
  "processing",
  "ready_for_delivery",
  "shipped",
  "delivered",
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
      "id, order_reference, customer_name, whatsapp_number, delivery_address, city, region, delivery_method, delivery_instructions, subtotal_amount, delivery_fee, total_amount, status, payment_status, stock_deducted, stock_deducted_at, stock_restored_at, reservation_active, reservation_expires_at, reservation_released_at, whatsapp_message, created_at, updated_at, order_items(id, product_id, product_name, sku, selected_color, selected_size, quantity, unit_price, total_price)",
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
    // Sweeping expired holds needs no target order: it frees every request
    // whose reservation has run out. Offered as a button so the dashboard can
    // be brought in line on demand instead of waiting for the next checkout to
    // do it opportunistically.
    if (body.release_expired === true) {
      const { data: released, error: sweepError } = await supabaseAdmin.rpc(
        "release_expired_herlux_reservations",
        { p_limit: 500 },
      );
      if (sweepError) {
        return NextResponse.json({ error: sweepError.message }, { status: 400 });
      }
      return NextResponse.json({ released: Number(released ?? 0) });
    }

    const id = typeof body.id === "string" ? body.id : "";
    if (!id) {
      return NextResponse.json({ error: "Order id is required." }, { status: 400 });
    }

    const nextStatus = typeof body.status === "string" ? body.status : undefined;
    const nextPaymentStatus =
      typeof body.payment_status === "string" ? body.payment_status : undefined;

    if (nextStatus && !ALLOWED_ORDER_STATUSES.has(nextStatus)) {
      return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    }
    if (nextPaymentStatus && !ALLOWED_PAYMENT_STATUSES.has(nextPaymentStatus)) {
      return NextResponse.json({ error: "Invalid payment status." }, { status: 400 });
    }

    // Freeing a hold is deliberately not a status change: the lead stays on
    // file and the request can still be confirmed later against live stock,
    // but the units return to the storefront instead of sitting on a request
    // the customer stopped answering.
    if (body.release_reservation === true) {
      if (nextStatus || nextPaymentStatus) {
        return NextResponse.json(
          { error: "Releasing a hold cannot be combined with a status change." },
          { status: 400 },
        );
      }
      const { error: releaseError } = await supabaseAdmin.rpc("release_herlux_reservation", {
        p_order_id: id,
        p_admin_id: auth.session.admin.id,
      });
      if (releaseError) {
        return NextResponse.json({ error: releaseError.message }, { status: 400 });
      }
    } else if (nextStatus === "cancelled") {
      const { error: cancelError } = await supabaseAdmin.rpc("cancel_herlux_order", {
        p_order_id: id,
        p_admin_id: auth.session.admin.id,
      });

      if (cancelError) {
        return NextResponse.json({ error: cancelError.message }, { status: 400 });
      }
    } else if (nextStatus && FULFILLMENT_STATUSES.has(nextStatus)) {
      const { error: confirmError } = await supabaseAdmin.rpc("confirm_herlux_order", {
        p_order_id: id,
        p_admin_id: auth.session.admin.id,
        p_target_status: nextStatus,
        p_payment_status: nextPaymentStatus ?? null,
      });

      if (confirmError) {
        return NextResponse.json({ error: confirmError.message }, { status: 400 });
      }
    } else {
      const updates: Record<string, unknown> = {
        admin_id: auth.session.admin.id,
        updated_at: new Date().toISOString(),
      };
      if (nextStatus) updates.status = nextStatus;
      if (nextPaymentStatus) updates.payment_status = nextPaymentStatus;

      const { error: updateError } = await supabaseAdmin
        .from("orders")
        .update(updates)
        .eq("id", id);

      if (updateError) {
        return NextResponse.json({ error: updateError.message }, { status: 400 });
      }
    }

    const { data: updated, error: fetchError } = await supabaseAdmin
      .from("orders")
      .select(
        "id, order_reference, status, payment_status, stock_deducted, stock_deducted_at, stock_restored_at, reservation_active, reservation_expires_at, reservation_released_at, updated_at",
      )
      .eq("id", id)
      .single();

    if (fetchError || !updated) {
      return NextResponse.json({ error: "Order updated, but failed to reload." }, { status: 500 });
    }

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
