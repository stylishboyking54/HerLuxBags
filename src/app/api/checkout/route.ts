import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type { DeliveryMethodId } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { consumeRateLimit, getClientKey } from "@/lib/rateLimit";
import { createReceiptToken } from "@/lib/receiptToken";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

/**
 * HerLuxBags takes purchase requests, not card payments. The storefront
 * advertises, the shopper fills in their details, and the sale is closed on
 * WhatsApp — so this route has exactly two jobs: never accept a request for a
 * bag that is not there, and never lose the lead.
 *
 * All inventory and money work happens inside `place_herlux_order`
 * (supabase/migrations/20261221_12_atomic_checkout_reservations.sql), which
 * locks the product rows, holds the units against products.reserved_quantity,
 * and writes the order plus its items in one transaction. Nothing here deducts
 * stock, computes a price, or trusts a value the browser supplied.
 */

/** Line as the browser submitted it: identifiers are untrusted until resolved. */
interface SubmittedCartItem {
  productId: string;
  slug?: string;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

/** Line resolved to a published product row, keyed by its database uuid. */
interface ResolvedCartItem {
  productId: string;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

/** Shape `herlux_order_payload` returns. numeric columns arrive as strings. */
interface PlacedOrderPayload {
  orderId: string;
  orderReference: string;
  status: string;
  paymentStatus: string;
  subtotal: number | string;
  deliveryFee: number | string;
  totalAmount: number | string;
  reservationActive: boolean;
  reservationExpiresAt: string | null;
  createdAt: string;
  items: {
    product_id: string;
    product_name: string;
    sku: string;
    selected_color: string | null;
    selected_size: string | null;
    quantity: number;
    unit_price: number | string;
    total_price: number | string;
  }[];
}

const VALID_DELIVERY_METHODS = new Set<DeliveryMethodId>([
  "accra_dispatch",
  "nationwide_courier",
  "boutique_pickup",
]);

// PostgREST filter strings are assembled by concatenation, so every identifier
// is matched against a strict allowlist before it goes in: a comma or a
// parenthesis would break out of the in.() list and change which rows the query
// asks for.
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const slugRegex = /^[a-z0-9][a-z0-9-]{0,79}$/;

// Client-generated token for one submission. A double-click, a dropped
// connection, or a retried fetch replays the order it already created instead
// of creating a twin. Deliberately optional: without it we skip dedupe rather
// than key on cart contents, which would permanently block a shopper who
// legitimately orders the same bag twice.
const idempotencyRegex = /^[A-Za-z0-9_-]{8,120}$/;

const ATTEMPTS_PER_WINDOW = 10;
const WINDOW_SECONDS = 60;

// Requests hold stock for 12 hours: long enough to message the shop the same
// evening, short enough that an abandoned cart stops squatting on a bag.
const RESERVATION_TTL_MINUTES = 720;

// Only the exceptions place_herlux_order raises on purpose are safe to show a
// shopper. Anything else is an infrastructure fault and gets a generic reply.
const BUSINESS_ERROR_CODES = new Set(["P0002", "22023"]);

function normalizeWhatsappNumber(raw: string): string {
  return raw.replace(/[\s\-()]/g, "");
}

export async function POST(request: NextRequest) {
  try {
    const key = getClientKey(request, "checkout");
    if (key) {
      const limit = consumeRateLimit(key, ATTEMPTS_PER_WINDOW, WINDOW_SECONDS);
      if (!limit.allowed) {
        return NextResponse.json(
          { error: "Too many attempts. Please wait a minute and try again." },
          { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
        );
      }
    }

    // Free anything an abandoned request is still holding before we ask for
    // units, so a shopper can buy a bag a dead cart was sitting on. One
    // statement against a partial index, and best-effort: a failure here costs
    // the request a retry, not the sale.
    await supabaseAdmin.rpc("release_expired_herlux_reservations", { p_limit: 50 });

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
    const idempotencyKey =
      typeof body.idempotencyKey === "string" &&
      idempotencyRegex.test(body.idempotencyKey.trim())
        ? body.idempotencyKey.trim()
        : null;

    // 1. Validate submitted customer details. Cart shape is checked where a
    //    bad line has to be reported per-item anyway.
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

    const submitted: SubmittedCartItem[] = [];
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
      submitted.push({
        productId,
        slug,
        quantity,
        selectedColor:
          typeof item?.selectedColor === "string" ? item.selectedColor.trim() : undefined,
        selectedSize:
          typeof item?.selectedSize === "string" ? item.selectedSize.trim() : undefined,
      });
    }

    // 2. Resolve every browser identifier against published rows. Prices and
    //    stock come from the database only; the browser's copy of them is used
    //    nowhere past this point.
    const ids = new Set<string>();
    const slugs = new Set<string>();
    for (const item of submitted) {
      if (uuidRegex.test(item.productId)) {
        ids.add(item.productId);
        continue;
      }
      const candidates = [item.slug, item.productId].filter(
        (s): s is string => typeof s === "string" && slugRegex.test(s),
      );
      if (candidates.length === 0) {
        return NextResponse.json(
          { error: "One or more products in your bag are not recognised." },
          { status: 400 },
        );
      }
      candidates.forEach((c) => slugs.add(c));
    }

    const filters: string[] = [];
    if (ids.size > 0) filters.push(`id.in.(${[...ids].join(",")})`);
    if (slugs.size > 0) filters.push(`slug.in.(${[...slugs].join(",")})`);

    const { data: dbProducts, error: productsError } = await supabaseAdmin
      .from("products")
      .select("id, slug, name, price, stock_quantity, reserved_quantity, published")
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

    const resolved: ResolvedCartItem[] = [];
    const requestedTotals = new Map<string, number>();
    for (const item of submitted) {
      const dbProduct =
        productMap.get(item.productId) ??
        (item.slug ? productMap.get(item.slug) : undefined);

      if (!dbProduct) {
        return NextResponse.json(
          {
            error:
              "One or more products in your bag are no longer available or have not been published yet.",
          },
          { status: 400 },
        );
      }

      resolved.push({
        productId: dbProduct.id,
        quantity: item.quantity,
        selectedColor: item.selectedColor,
        selectedSize: item.selectedSize,
      });
      requestedTotals.set(
        dbProduct.id,
        (requestedTotals.get(dbProduct.id) ?? 0) + item.quantity,
      );
    }

    // 3. Courtesy availability check, using the same arithmetic the storefront
    //    shows: on-hand minus what other live requests are holding. It exists so
    //    the shopper learns which bag failed before a transaction is spent. The
    //    authoritative check is inside place_herlux_order, under a row lock —
    //    that is what actually stops two people taking the last unit.
    for (const [productId, neededQty] of requestedTotals) {
      const dbProduct = productMap.get(productId)!;
      const available = Math.max(
        0,
        dbProduct.stock_quantity - (dbProduct.reserved_quantity ?? 0),
      );
      if (available < neededQty) {
        return NextResponse.json(
          {
            error:
              available === 0
                ? `"${dbProduct.name}" is currently sold out.`
                : `Only ${available} unit(s) of "${dbProduct.name}" left in stock.`,
          },
          { status: 400 },
        );
      }
    }

    // 4. Hand the resolved uuid ids to the RPC: identifiers and the shopper's
    //    own text, nothing else. It assigns the reference, prices every line
    //    from the locked row, holds the units, and writes order + items together.
    const { data: rawPlaced, error: placeError } = await supabaseAdmin.rpc(
      "place_herlux_order",
      {
        p_payload: {
          items: resolved.map((line) => ({
            product_id: line.productId,
            quantity: line.quantity,
            selectedColor: line.selectedColor ?? "",
            selectedSize: line.selectedSize ?? "",
          })),
          idempotencyKey,
          customerName: fullName,
          whatsapp,
          address,
          city,
          region,
          deliveryMethod,
          instructions,
          leadSource: "storefront",
        },
        p_ttl_minutes: RESERVATION_TTL_MINUTES,
      },
    );

    if (placeError || !rawPlaced) {
      const code = (placeError as { code?: string } | null)?.code;
      if (code && BUSINESS_ERROR_CODES.has(code)) {
        // Sold out, insufficient stock, unrecognised product, rejected line —
        // all written to be read by the shopper.
        return NextResponse.json({ error: placeError?.message ?? "" }, { status: 400 });
      }
      return NextResponse.json(
        { error: "We could not place your request just now. Please try again." },
        { status: 500 },
      );
    }

    const placed = rawPlaced as unknown as PlacedOrderPayload;
    const subtotal = Number(placed.subtotal);
    const totalAmount = Number(placed.totalAmount);

    // 5. Compose the WhatsApp message from the reference the database assigned.
    //    Done after the insert rather than before it, so no placeholder literal
    //    can ever survive into a stored row.
    const lines = [...placed.items].sort((a, b) =>
      a.product_name.localeCompare(b.product_name),
    );
    const summaryLines = lines.map((line) => {
      const unit = Number(line.unit_price);
      const lineTotal = Number(line.total_price);
      const variantTag = [line.selected_color, line.selected_size]
        .filter(Boolean)
        .join(" / ");
      return `• ${line.quantity} × ${line.product_name}${variantTag ? ` (${variantTag})` : ""} @ ${formatPrice(unit)} = ${formatPrice(lineTotal)}`;
    });

    const heldUntil = placed.reservationExpiresAt
      ? new Date(placed.reservationExpiresAt).toLocaleString()
      : null;

    const whatsappText = [
      `Hello HerLuxBags ✨`,
      `I would like to confirm my order *${placed.orderReference}*${
        heldUntil ? ` (held for me until ${heldUntil})` : ""
      }:`,
      ``,
      `*Items:*`,
      ...summaryLines,
      ``,
      `*Subtotal:* ${formatPrice(subtotal)}`,
      `*Delivery:* Fee will be negotiated after sale`,
      `*Total (Items):* ${formatPrice(totalAmount)}`,
      ``,
      `*Customer Details:*`,
      `Name: ${fullName}`,
      `WhatsApp: ${whatsapp}`,
      `Address: ${address}, ${city}, ${region}`,
      ...(instructions ? [`Notes: ${instructions}`] : []),
    ].join("\n");

    const { data: settings } = await supabaseAdmin
      .from("business_settings")
      .select("meta")
      .limit(1)
      .maybeSingle();
    const storeWhatsapp = String(
      (settings?.meta as { whatsappNumber?: string } | null)?.whatsappNumber ||
        "233557582114",
    ).replace(/[^0-9]/g, "");
    const whatsappUrl = `https://wa.me/${storeWhatsapp}?text=${encodeURIComponent(whatsappText)}`;

    // Best-effort copy for the admin dashboard, which lists whatsapp_message.
    // The shopper already holds the working link in this response, so a failure
    // here costs the dashboard a convenience and not the sale — which is why it
    // is not worth wrapping the placement in a second transaction.
    await supabaseAdmin
      .from("orders")
      .update({ whatsapp_message: whatsappText })
      .eq("id", placed.orderId);

    return NextResponse.json(
      {
        success: true,
        orderReference: placed.orderReference,
        receiptUrl: `/receipts/${encodeURIComponent(placed.orderReference)}?token=${createReceiptToken(placed.orderReference)}`,
        status: placed.status,
        paymentStatus: placed.paymentStatus,
        subtotal,
        deliveryFee: Number(placed.deliveryFee),
        totalAmount,
        reservationExpiresAt: placed.reservationExpiresAt,
        items: lines.map((line) => ({
          product_name: line.product_name,
          sku: line.sku,
          selected_color: line.selected_color,
          selected_size: line.selected_size,
          quantity: line.quantity,
          unit_price: Number(line.unit_price),
          total_price: Number(line.total_price),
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

export async function GET() {
  return NextResponse.json({ error: "Method not allowed." }, { status: 405 });
}