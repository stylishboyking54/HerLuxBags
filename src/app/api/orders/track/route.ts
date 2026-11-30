import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getDeliveryMethodLabel } from "@/lib/delivery";
import {
  createReceiptToken,
  getReceiptNumber,
  phonesMatch,
} from "@/lib/receiptToken";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const orderReference =
      typeof body.orderReference === "string"
        ? body.orderReference.trim().toUpperCase()
        : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    if (!orderReference || !phone) {
      return NextResponse.json(
        { error: "Both order reference and phone number are required." },
        { status: 400 },
      );
    }

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select(
        "id, order_reference, customer_name, whatsapp_number, delivery_address, city, region, delivery_method, subtotal_amount, delivery_fee, total_amount, status, payment_status, created_at, order_items(id, product_name, sku, selected_color, selected_size, quantity, unit_price, total_price)",
      )
      .eq("order_reference", orderReference)
      .maybeSingle();

    if (error || !order || !phonesMatch(order.whatsapp_number, phone)) {
      return NextResponse.json(
        {
          error:
            "No matching order found. Please verify your order reference and WhatsApp/phone number.",
        },
        { status: 404 },
      );
    }

    const token = createReceiptToken(orderReference);

    return NextResponse.json({
      orderReference: order.order_reference,
      receiptNumber: getReceiptNumber(order.order_reference || orderReference),
      receiptToken: token,
      receiptUrl: `/receipts/${encodeURIComponent(orderReference)}?token=${token}`,
      customerName: order.customer_name,
      customerPhone: order.whatsapp_number,
      deliveryAddress: `${order.delivery_address}, ${order.city}, ${order.region}`,
      deliveryMethod: getDeliveryMethodLabel(order.delivery_method || ""),
      subtotal: Number(order.subtotal_amount),
      deliveryFee: Number(order.delivery_fee),
      totalAmount: Number(order.total_amount),
      status: order.status,
      paymentStatus: order.payment_status,
      createdAt: order.created_at,
      items: order.order_items ?? [],
    });
  } catch {
    return NextResponse.json({ error: "Invalid tracking request." }, { status: 400 });
  }
}
