"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { getDeliveryMethodLabel } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";

export interface AdminOrderItem {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  selected_color: string | null;
  selected_size: string | null;
  quantity: number;
  unit_price: number | string;
  total_price: number | string;
}

export interface AdminOrderRow {
  id: string;
  order_reference: string | null;
  customer_name: string | null;
  whatsapp_number: string | null;
  delivery_address: string | null;
  city: string | null;
  region: string | null;
  delivery_method: string | null;
  delivery_instructions: string | null;
  subtotal_amount: number | string;
  delivery_fee: number | string;
  total_amount: number | string;
  status: string;
  payment_status: string;
  whatsapp_message: string | null;
  created_at: string;
  order_items?: AdminOrderItem[];
}

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  shipped: "bg-purple-100 text-purple-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-red-100 text-red-800",
};

export function OrdersManager({ initialOrders }: { initialOrders: AdminOrderRow[] }) {
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRow | null>(null);
  const [pendingUpdate, setPendingUpdate] = useState<{
    order: AdminOrderRow;
    nextStatus: string;
    nextPayment: string;
    deductStock: boolean;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = orders.filter((o) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (o.order_reference ?? "").toLowerCase().includes(q) ||
      (o.customer_name ?? "").toLowerCase().includes(q) ||
      (o.whatsapp_number ?? "").toLowerCase().includes(q) ||
      (o.city ?? "").toLowerCase().includes(q);
    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const applyOrderUpdate = async () => {
    if (!pendingUpdate) return;
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: pendingUpdate.order.id,
          status: pendingUpdate.nextStatus,
          payment_status: pendingUpdate.nextPayment,
          deductStock: pendingUpdate.deductStock,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Failed to update order.");
        setPendingUpdate(null);
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === pendingUpdate.order.id
            ? {
                ...o,
                status: pendingUpdate.nextStatus,
                payment_status: pendingUpdate.nextPayment,
              }
            : o,
        ),
      );
      if (selectedOrder?.id === pendingUpdate.order.id) {
        setSelectedOrder({
          ...selectedOrder,
          status: pendingUpdate.nextStatus,
          payment_status: pendingUpdate.nextPayment,
        });
      }
      setFeedback(`Order ${pendingUpdate.order.order_reference || ""} updated.`);
      setPendingUpdate(null);
    } catch {
      setFeedback("Network error while updating order.");
      setPendingUpdate(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-accent">
          Order Fulfillment
        </p>
        <h1 className="font-serif text-3xl text-foreground">Customer Orders</h1>
      </div>

      {feedback ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 font-sans text-xs text-foreground">
          {feedback}
        </div>
      ) : null}

      <div className="rounded-xl border border-border bg-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by order reference, customer, WhatsApp, or city…"
          className="md:col-span-8 rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm focus:border-accent focus:outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="md:col-span-4 rounded-lg border border-border bg-background px-3 py-2 font-sans text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/50 font-sans text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="py-3.5 px-4">Reference</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Destination</th>
                <th className="py-3.5 px-4 text-right">Total</th>
                <th className="py-3.5 px-4 text-center">Order Status</th>
                <th className="py-3.5 px-4 text-center">Payment</th>
                <th className="py-3.5 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-sans text-sm">
              {filtered.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="hover:bg-muted/40 cursor-pointer"
                >
                  <td className="py-3.5 px-4 font-medium text-foreground">
                    {order.order_reference || order.id.slice(0, 8)}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-foreground">{order.customer_name || "—"}</p>
                    <p className="text-xs text-muted-foreground">{order.whatsapp_number || "—"}</p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-muted-foreground">
                    {order.city || "—"}, {order.region || "—"}
                  </td>
                  <td className="py-3.5 px-4 text-right font-medium">
                    {formatPrice(Number(order.total_amount))}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                        STATUS_BADGE[order.status] || "bg-muted text-foreground"
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                        order.payment_status === "paid"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {order.payment_status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right text-xs text-muted-foreground">
                    {new Date(order.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-sm text-muted-foreground">
                    No matching orders found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Drawer / Modal */}
      {selectedOrder ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-40 flex items-center justify-center bg-espresso/50 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="font-sans text-[11px] tracking-[0.18em] uppercase text-accent">
                  Order Summary
                </p>
                <h2 className="font-serif text-2xl text-foreground">
                  {selectedOrder.order_reference || selectedOrder.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-full border border-border px-3.5 py-1.5 font-sans text-xs hover:bg-muted"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-xs">
              <div className="rounded-lg bg-muted/50 p-4 space-y-1">
                <p className="uppercase tracking-wider text-muted-foreground">Customer</p>
                <p className="text-sm font-medium text-foreground">{selectedOrder.customer_name}</p>
                <p className="text-muted-foreground">WhatsApp: {selectedOrder.whatsapp_number}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-4 space-y-1">
                <p className="uppercase tracking-wider text-muted-foreground">Delivery</p>
                <p className="text-sm font-medium text-foreground">
                  {getDeliveryMethodLabel(selectedOrder.delivery_method || "")}
                </p>
                <p className="text-muted-foreground">
                  {selectedOrder.delivery_address}, {selectedOrder.city}, {selectedOrder.region}
                </p>
                {selectedOrder.delivery_instructions ? (
                  <p className="text-foreground pt-1">
                    Notes: {selectedOrder.delivery_instructions}
                  </p>
                ) : null}
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2">
              <p className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Itemized Price Snapshots
              </p>
              <div className="rounded-lg border border-border divide-y divide-border font-sans text-sm">
                {(selectedOrder.order_items ?? []).map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-foreground">
                        {item.quantity} &times; {item.product_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        SKU: {item.sku}
                        {item.selected_color ? ` · Finish: ${item.selected_color}` : ""}
                        {item.selected_size ? ` · Size: ${item.selected_size}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{formatPrice(Number(item.total_price))}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatPrice(Number(item.unit_price))} each
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-muted/40 p-4 space-y-1.5 font-sans text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatPrice(Number(selectedOrder.subtotal_amount))}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery fee</span>
                <span>{formatPrice(Number(selectedOrder.delivery_fee))}</span>
              </div>
              <div className="flex justify-between font-semibold text-base border-t border-border pt-2">
                <span>Total</span>
                <span>{formatPrice(Number(selectedOrder.total_amount))}</span>
              </div>
            </div>

            {/* Status Update Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
              {selectedOrder.status === "pending" ? (
                <button
                  type="button"
                  onClick={() =>
                    setPendingUpdate({
                      order: selectedOrder,
                      nextStatus: "confirmed",
                      nextPayment: selectedOrder.payment_status,
                      deductStock: true,
                    })
                  }
                  className="rounded-full bg-primary text-primary-foreground px-4 py-2 font-sans text-xs font-medium hover:opacity-90"
                >
                  Confirm Order &amp; Deduct Stock
                </button>
              ) : null}

              {selectedOrder.status !== "completed" && selectedOrder.status !== "cancelled" ? (
                <button
                  type="button"
                  onClick={() =>
                    setPendingUpdate({
                      order: selectedOrder,
                      nextStatus: "completed",
                      nextPayment: "paid",
                      deductStock: selectedOrder.status === "pending",
                    })
                  }
                  className="rounded-full bg-emerald-700 text-white px-4 py-2 font-sans text-xs font-medium hover:opacity-90"
                >
                  Mark Completed &amp; Paid
                </button>
              ) : null}

              {selectedOrder.status !== "cancelled" && selectedOrder.status !== "completed" ? (
                <button
                  type="button"
                  onClick={() =>
                    setPendingUpdate({
                      order: selectedOrder,
                      nextStatus: "cancelled",
                      nextPayment: selectedOrder.payment_status,
                      deductStock: false,
                    })
                  }
                  className="rounded-full border border-red-300 text-red-700 px-4 py-2 font-sans text-xs font-medium hover:bg-red-50"
                >
                  Cancel Order
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(pendingUpdate)}
        title={`Update order ${pendingUpdate?.order.order_reference || ""}?`}
        description={
          pendingUpdate?.deductStock
            ? `Change status to "${pendingUpdate.nextStatus}" and deduct ordered quantities from product inventory.`
            : `Change order status to "${pendingUpdate?.nextStatus}".`
        }
        confirmLabel="Update Order"
        destructive={pendingUpdate?.nextStatus === "cancelled"}
        loading={saving}
        onConfirm={applyOrderUpdate}
        onCancel={() => setPendingUpdate(null)}
      />
    </div>
  );
}
