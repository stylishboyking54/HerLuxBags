import { notFound } from "next/navigation";
import { ReceiptActions } from "@/components/receipt/receipt-actions";
import { ReceiptUnlockForm } from "@/components/receipt/receipt-unlock-form";
import { SITE_BRAND } from "@/data/homepage";
import { getAdminSession } from "@/lib/adminAuth";
import { getDeliveryMethodLabel } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { getReceiptNumber, verifyReceiptToken } from "@/lib/receiptToken";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function DigitalReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ reference }, { token }, adminSession] = await Promise.all([
    params,
    searchParams,
    getAdminSession(),
  ]);

  const orderReference = decodeURIComponent(reference).trim().toUpperCase();
  const isAuthorized =
    Boolean(adminSession) || (token ? verifyReceiptToken(orderReference, token) : false);

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-background py-14 px-4">
        <ReceiptUnlockForm orderReference={orderReference} />
      </div>
    );
  }

  const { data: order, error } = await supabaseAdmin
    .from("orders")
    .select(
      "id, order_reference, customer_name, whatsapp_number, delivery_address, city, region, delivery_method, subtotal_amount, delivery_fee, total_amount, status, payment_status, created_at, order_items(id, product_name, sku, selected_color, selected_size, quantity, unit_price, total_price)",
    )
    .eq("order_reference", orderReference)
    .maybeSingle();

  if (error || !order) {
    notFound();
  }

  const receiptNumber = getReceiptNumber(order.order_reference || orderReference);

  return (
    <div className="min-h-screen bg-background py-8 px-4 print:bg-white print:py-0 print:px-0">
      <div className="max-w-3xl mx-auto">
        <ReceiptActions />

        <article className="rounded-xl border border-border bg-card p-6 sm:p-10 shadow-sm space-y-8 print:border-none print:shadow-none print:p-6">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-6">
            <div className="space-y-1">
              <p className="font-serif text-2xl tracking-[0.24em] uppercase text-foreground">
                {SITE_BRAND.name}
              </p>
              <p className="font-sans text-xs text-muted-foreground">
                {SITE_BRAND.boutique.address} &middot; {SITE_BRAND.tagline}
              </p>
              <p className="font-sans text-xs text-muted-foreground">
                {SITE_BRAND.boutique.hours}
              </p>
            </div>

            <div className="sm:text-right space-y-1 font-sans text-xs">
              <p className="uppercase tracking-[0.18em] text-accent font-medium">
                Official Digital Receipt
              </p>
              <p className="text-sm font-semibold text-foreground">{receiptNumber}</p>
              <p className="text-muted-foreground">
                Order Ref: <span className="text-foreground font-medium">{order.order_reference}</span>
              </p>
              <p className="text-muted-foreground">
                Date: {new Date(order.created_at).toLocaleString()}
              </p>
            </div>
          </header>

          {/* Customer & Status */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 font-sans text-xs">
            <div className="space-y-1">
              <p className="uppercase tracking-[0.14em] text-muted-foreground">Billed To</p>
              <p className="text-sm font-medium text-foreground">{order.customer_name}</p>
              <p className="text-muted-foreground">Phone: {order.whatsapp_number}</p>
              <p className="text-muted-foreground">
                {order.delivery_address}, {order.city}, {order.region}
              </p>
            </div>

            <div className="space-y-1.5 sm:text-right">
              <p className="uppercase tracking-[0.14em] text-muted-foreground">Order &amp; Payment</p>
              <p className="text-foreground">
                Order Status:{" "}
                <span className="font-semibold uppercase tracking-wider">
                  {order.status.replace(/_/g, " ")}
                </span>
              </p>
              <p className="text-foreground">
                Payment Status:{" "}
                <span className="font-semibold uppercase tracking-wider">
                  {order.payment_status}
                </span>
              </p>
              <p className="text-muted-foreground">
                Delivery: {getDeliveryMethodLabel(order.delivery_method || "")}
              </p>
            </div>
          </section>

          {/* Line Items */}
          <section className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-sans text-sm">
              <thead>
                <tr className="border-y border-border bg-muted/40 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th className="py-3 px-3">Item</th>
                  <th className="py-3 px-3 text-center">Qty</th>
                  <th className="py-3 px-3 text-right">Unit Price</th>
                  <th className="py-3 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(order.order_items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="py-3.5 px-3">
                      <p className="font-medium text-foreground">{item.product_name}</p>
                      <p className="text-xs text-muted-foreground">
                        SKU: {item.sku}
                        {item.selected_color ? ` · Finish: ${item.selected_color}` : ""}
                        {item.selected_size ? ` · Size: ${item.selected_size}` : ""}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-center">{item.quantity}</td>
                    <td className="py-3.5 px-3 text-right">
                      {formatPrice(Number(item.unit_price))}
                    </td>
                    <td className="py-3.5 px-3 text-right font-medium">
                      {formatPrice(Number(item.total_price))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Totals */}
          <section className="flex justify-end">
            <div className="w-full max-w-xs space-y-2 font-sans text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatPrice(Number(order.subtotal_amount))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery Fee</span>
                <span>
                  {Number(order.delivery_fee) === 0
                    ? "Negotiated after sale"
                    : formatPrice(Number(order.delivery_fee))}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-3 font-serif text-xl text-foreground">
                <span>Total</span>
                <span>{formatPrice(Number(order.total_amount))}</span>
              </div>
            </div>
          </section>

          <footer className="border-t border-border pt-5 text-center font-sans text-[11px] text-muted-foreground space-y-1">
            <p>
              Thank you for shopping with HerLuxBags. Original order prices are preserved on this receipt.
            </p>
            <p>7-day exchange policy applies to unworn items with tags intact.</p>
          </footer>
        </article>
      </div>
    </div>
  );
}
