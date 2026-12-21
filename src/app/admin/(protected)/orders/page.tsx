import { OrdersManager, type AdminOrderRow } from "@/components/admin/orders-manager";
import { requireAdminPage } from "@/lib/adminAuth";
import { createReceiptToken } from "@/lib/receiptToken";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await requireAdminPage();

  const { data } = await supabaseAdmin
    .from("orders")
    .select(
      "id, order_reference, customer_name, whatsapp_number, delivery_address, city, region, delivery_method, delivery_instructions, subtotal_amount, delivery_fee, total_amount, status, payment_status, stock_deducted, reservation_active, reservation_expires_at, reservation_released_at, whatsapp_message, created_at, order_items(id, product_id, product_name, sku, selected_color, selected_size, quantity, unit_price, total_price)",
    )
    .order("created_at", { ascending: false });

  const ordersWithTokens = (data ?? []).map((o) => ({
    ...o,
    receipt_token: o.order_reference ? createReceiptToken(o.order_reference) : "",
  }));

  return <OrdersManager initialOrders={ordersWithTokens as AdminOrderRow[]} />;
}
