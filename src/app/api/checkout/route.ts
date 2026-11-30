import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
  calculateDeliveryFee,
  getDeliveryMethodLabel,
  type DeliveryMethodId,
} from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { generateOrderReference } from "@/lib/orderRef";
import { createReceiptToken } from "@/lib/receiptToken";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

interface CheckoutCartItemInput {
  productId: string;
  slug?: string;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

const VALID_DELIVERY_METHODS = new Set<DeliveryMethodId>([
  "accra_dispatch",
  "nationwide_courier",
  "boutique_pickup",
]);

function normalizeWhatsappNumber(raw: string): string {
  return raw.replace(/[\s\-()]/g, "");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const whatsappRaw = typeof body.whatsapp === "string" ? body.whatsapp.trim() : "";
    const whatsapp = normalizeWhatsappNumber(whatsappRaw);
    const address = typeof body.address === "string" ? body.address.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const region = typeof body.region === "string" ? body.region.trim() : "";
    const deliveryMethod = body.deliveryMethod as DeliveryMethodId;
    const instructions =
      typeof body.instructions === "string" ? body.instructions.trim() : "";
    const rawCart = Array.isArray(body.cart) ? body.cart : [];

    // 1. Validate submitted customer & cart data
    const fieldErrors: Record<string, string> = {};
    if (fullName.length < 2) fieldErrors.fullName = "Full name is required.";
    if (!/^\+?[0-9]{9,15}$/.test(whatsapp)) {
      fieldErrors.whatsapp = "Enter a valid WhatsApp phone number (9–15 digits).";
    }
    if (address.length < 4) fieldErrors.address = "Delivery address is required.";
    if (city.length < 2) fieldErrors.city = "City or town is required.";
    if (region.length < 2) fieldErrors.region = "Region is required.";
    if (!VALID_DELIVERY_METHODS.has(deliveryMethod)) {
      fieldErrors.deliveryMethod = "Select a valid delivery method.";
    }
    if (rawCart.length === 0) {
      fieldErrors.cart = "Your shopping bag is empty.";
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { error: "Please complete all required checkout fields.", fieldErrors },
        { status: 400 },
      );
    }

    const cartItems: CheckoutCartItemInput[] = [];
    for (const item of rawCart) {
      const productId = typeof item?.productId === "string" ? item.productId.trim() : "";
      const slug = typeof item?.slug === "string" ? item.slug.trim() : undefined;
      const quantity = Number(item?.quantity);
      if (!productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return NextResponse.json(
          { error: "Invalid cart item quantity or product identifier." },
          { status: 400 },
        );
      }
      cartItems.push({
        productId,
        slug,
        quantity,
        selectedColor:
          typeof item?.selectedColor === "string" ? item.selectedColor.trim() : undefined,
        selectedSize:
          typeof item?.selectedSize === "string" ? item.selectedSize.trim() : undefined,
      });
    }

    // 2. Fetch published products from database (never trust browser prices or stock)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const ids = cartItems.map((c) => c.productId).filter((id) => uuidRegex.test(id));
    const slugs = cartItems
      .flatMap((c) => [c.slug, !uuidRegex.test(c.productId) ? c.productId : undefined])
      .filter((s): s is string => Boolean(s));

    const filters: string[] = [];
    if (ids.length > 0) filters.push(`id.in.(${ids.join(",")})`);
    if (slugs.length > 0) filters.push(`slug.in.(${slugs.join(",")})`);

    if (filters.length === 0) {
      return NextResponse.json(
        { error: "Unable to verify products in the catalog." },
        { status: 400 },
      );
    }

    const { data: dbProducts, error: productsError } = await supabaseAdmin
      .from("products")
      .select("id, slug, name, sku, price, stock_quantity, published")
      .or(filters.join(","))
      .eq("published", true);

    if (productsError) {
      return NextResponse.json(
        {
          error:
            "Catalog database is not ready yet. Please ensure Supabase migrations and products are initialized.",
        },
        { status: 500 },
      );
    }

    const productMap = new Map<string, (typeof dbProducts)[number]>();
    for (const p of dbProducts ?? []) {
      productMap.set(p.id, p);
      if (p.slug) productMap.set(p.slug, p);
    }

    // 3. Aggregate quantities per product to accurately check stock across variants
    const requestedTotalsByProduct = new Map<string, number>();
    for (const item of cartItems) {
      const dbProduct =
        productMap.get(item.productId) ?? (item.slug ? productMap.get(item.slug) : undefined);

      if (!dbProduct) {
        return NextResponse.json(
          {
            error:
              "One or more products in your bag are no longer available or have not been published yet.",
          },
          { status: 400 },
        );
      }

      const prevTotal = requestedTotalsByProduct.get(dbProduct.id) ?? 0;
      requestedTotalsByProduct.set(dbProduct.id, prevTotal + item.quantity);
    }

    for (const [prodId, neededQty] of requestedTotalsByProduct.entries()) {
      const dbProduct = productMap.get(prodId)!;
      if (dbProduct.stock_quantity < neededQty) {
        return NextResponse.json(
          {
            error:
              dbProduct.stock_quantity === 0
                ? `"${dbProduct.name}" is currently sold out.`
                : `Only ${dbProduct.stock_quantity} unit(s) of "${dbProduct.name}" left in stock.`,
          },
          { status: 400 },
        );
      }
    }

    // 4. Server-side price & delivery calculation
    let subtotalAmount = 0;
    const orderItemsToInsert: {
      product_id: string;
      product_name: string;
      sku: string;
      selected_color: string | null;
      selected_size: string | null;
      quantity: number;
      unit_price: number;
    }[] = [];

    const summaryLines: string[] = [];

    for (const item of cartItems) {
      const dbProduct =
        productMap.get(item.productId) ?? (item.slug ? productMap.get(item.slug) : undefined)!;
      const unitPrice = Number(dbProduct.price);
      const lineTotal = unitPrice * item.quantity;
      subtotalAmount += lineTotal;

      orderItemsToInsert.push({
        product_id: dbProduct.id,
        product_name: dbProduct.name,
        sku: dbProduct.sku,
        selected_color: item.selectedColor || null,
        selected_size: item.selectedSize || null,
        quantity: item.quantity,
        unit_price: unitPrice,
      });

      const variantTag = [item.selectedColor, item.selectedSize].filter(Boolean).join(" / ");
      summaryLines.push(
        `• ${item.quantity} × ${dbProduct.name}${variantTag ? ` (${variantTag})` : ""} @ ${formatPrice(unitPrice)} = ${formatPrice(lineTotal)}`,
      );
    }

    const { data: settings } = await supabaseAdmin
      .from("business_settings")
      .select("meta")
      .limit(1)
      .maybeSingle();

    const meta = (settings?.meta ?? {}) as {
      whatsappNumber?: string;
      standardDeliveryFee?: number;
      expressDeliveryFee?: number;
      freeDeliveryThreshold?: number;
    };

    const deliveryFee = calculateDeliveryFee(deliveryMethod, subtotalAmount, meta);
    const totalAmount = subtotalAmount + deliveryFee;

    // 5. Generate unique order reference and create pending order (never auto-mark paid)
    const orderReference = generateOrderReference();
    const deliveryLabel = getDeliveryMethodLabel(deliveryMethod);

    const whatsappMessageLines = [
      `Hello HerLuxBags ✨`,
      `I would like to confirm my order *${orderReference}*:`,
      ``,
      `*Items:*`,
      ...summaryLines,
      ``,
      `*Subtotal:* ${formatPrice(subtotalAmount)}`,
      `*Delivery (${deliveryLabel}):* ${deliveryFee === 0 ? "Free" : formatPrice(deliveryFee)}`,
      `*Total:* ${formatPrice(totalAmount)}`,
      ``,
      `*Customer Details:*`,
      `Name: ${fullName}`,
      `WhatsApp: ${whatsapp}`,
      `Address: ${address}, ${city}, ${region}`,
      ...(instructions ? [`Notes: ${instructions}`] : []),
    ];

    const whatsappText = whatsappMessageLines.join("\n");
    const storeWhatsapp = (meta.whatsappNumber || "233000000000").replace(/[^0-9]/g, "");
    const whatsappUrl = `https://wa.me/${storeWhatsapp}?text=${encodeURIComponent(whatsappText)}`;

    const { data: createdOrder, error: orderError } = await supabaseAdmin
      .from("orders")
      .insert({
        order_reference: orderReference,
        customer_name: fullName,
        whatsapp_number: whatsapp,
        delivery_address: address,
        city,
        region,
        delivery_method: deliveryMethod,
        delivery_instructions: instructions || null,
        subtotal_amount: subtotalAmount,
        delivery_fee: deliveryFee,
        total_amount: totalAmount,
        status: "pending",
        payment_status: "unpaid",
        whatsapp_message: whatsappText,
      })
      .select("id, order_reference, subtotal_amount, delivery_fee, total_amount, status, created_at")
      .single();

    if (orderError || !createdOrder) {
      return NextResponse.json(
        { error: orderError?.message || "Failed to create order." },
        { status: 500 },
      );
    }

    // 6. Store immutable order_items price snapshots
    const { error: itemsError } = await supabaseAdmin.from("order_items").insert(
      orderItemsToInsert.map((li) => ({
        order_id: createdOrder.id,
        ...li,
      })),
    );

    if (itemsError) {
      await supabaseAdmin.from("orders").delete().eq("id", createdOrder.id);
      return NextResponse.json(
        { error: itemsError.message || "Failed to store order items." },
        { status: 500 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        orderReference: createdOrder.order_reference,
        receiptUrl: `/receipts/${encodeURIComponent(orderReference)}?token=${createReceiptToken(orderReference)}`,
        status: createdOrder.status,
        subtotal: subtotalAmount,
        deliveryFee,
        totalAmount,
        items: orderItemsToInsert.map((li) => ({
          ...li,
          total_price: li.unit_price * li.quantity,
        })),
        whatsappMessage: whatsappText,
        whatsappUrl,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: "Unable to process checkout request." }, { status: 400 });
  }
}
