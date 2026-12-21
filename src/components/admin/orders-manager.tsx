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
  stock_deducted?: boolean;
  reservation_active?: boolean;
  reservation_expires_at?: string | null;
  reservation_released_at?: string | null;
  receipt_token?: string;
  whatsapp_message: string | null;
  created_at: string;
  order_items?: AdminOrderItem[];
}

const ORDER_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "ready_for_delivery", label: "Ready for Delivery" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
] as const;

const STATUS_LABEL: Record<string, string> = Object.fromEntries(
  ORDER_STATUS_OPTIONS.map((o) => [o.value, o.label]),
);

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-indigo-100 text-indigo-800",
  ready_for_delivery: "bg-cyan-100 text-cyan-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-emerald-100 text-emerald-800",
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

      const nextStockDeducted = Boolean(json.stock_deducted);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === pendingUpdate.order.id
            ? {
                ...o,
                status: pendingUpdate.nextStatus,
                payment_status: pendingUpdate.nextPayment,
                stock_deducted: nextStockDeducted,
              }
            : o,
        ),
      );
      if (selectedOrder?.id === pendingUpdate.order.id) {
        setSelectedOrder({
          ...selectedOrder,
          status: pendingUpdate.nextStatus,
          payment_status: pendingUpdate.nextPayment,
          stock_deducted: nextStockDeducted,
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

  /**
   * Frees the units a pending request is holding without touching the request
   * itself: the customer details stay on file and the order can still be
   * confirmed later against live stock.
   */
  const releaseHold = async (order: AdminOrderRow) => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, release_reservation: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Failed to release the hold.");
        return;
      }
      const patch = {
        reservation_active: Boolean(json.reservation_active),
        reservation_released_at: json.reservation_released_at ?? null,
      };
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...patch } : o)));
      setSelectedOrder((prev) => (prev?.id === order.id ? { ...prev, ...patch } : prev));
      setFeedback("Hold released for " + (order.order_reference || order.id) + ".");
    } catch {
      setFeedback("Network error while releasing the hold.");
    } finally {
      setSaving(false);
    }
  };

  const sweepExpiredHolds = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ release_expired: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Failed to release expired holds.");
        return;
      }
      setFeedback(
        json.released
          ? "Released " + json.released + " expired hold(s). Reload to see updated stock."
          : "No expired holds to release.",
      );
    } catch {
      setFeedback("Network error while releasing expired holds.");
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
          {ORDER_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <div className="md:col-span-12 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={sweepExpiredHolds}
            className="rounded-full border border-border bg-background px-4 py-2 font-sans text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50"
          >
            Release Expired Holds
          </button>
          <span className="font-sans text-xs text-muted-foreground">
            Frees stock held by requests whose reservation has run out.
          </span>
        </div>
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
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        STATUS_BADGE[order.status] || "bg-muted text-foreground"
                      }`}
                    >
                      {STATUS_LABEL[order.status] || order.status}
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
                <span>
                  {Number(selectedOrder.delivery_fee) > 0
                    ? formatPrice(Number(selectedOrder.delivery_fee))
                    : "Negotiated on WhatsApp"}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-base border-t border-border pt-2">
                <span>Total</span>
                <span>{formatPrice(Number(selectedOrder.total_amount))}</span>
              </div>
            </div>

            {/* Status Update Actions */}
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans">
                <span className="text-muted-foreground">
                  Inventory state:{" "}
                  <strong className="text-foreground">
                    {selectedOrder.stock_deducted
                      ? "Stock Deducted"
                      : selectedOrder.reservation_active
                        ? "Held for this request"
                        : "Not Deducted"}
                  </strong>
                  {selectedOrder.reservation_active && selectedOrder.reservation_expires_at ? (
                    <span className="text-muted-foreground">
                      {" "}until {new Date(selectedOrder.reservation_expires_at).toLocaleString()}
                    </span>
                  ) : null}
                </span>
                {selectedOrder.order_reference ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedOrder.reservation_active ? (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => releaseHold(selectedOrder)}
                        className="rounded-full border border-amber-300 text-amber-800 px-3.5 py-1.5 font-medium hover:bg-amber-50 disabled:opacity-50"
                      >
                        Release Hold
                      </button>
                    ) : null}
                    <a
                      href={`/receipts/${encodeURIComponent(selectedOrder.order_reference)}${
                        selectedOrder.receipt_token
                          ? `?token=${selectedOrder.receipt_token}`
                          : ""
                      }`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-border px-3.5 py-1.5 font-medium text-foreground hover:bg-muted"
                    >
                      View Digital Receipt
                    </a>
                    {selectedOrder.whatsapp_number ? (
                      <a
                        href={`https://wa.me/${selectedOrder.whatsapp_number.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                          `Hello ${selectedOrder.customer_name || ""},\n\nHere is your official HerLuxBags digital receipt for order ${selectedOrder.order_reference}:\n${typeof window !== "undefined" ? window.location.origin : ""}/receipts/${encodeURIComponent(selectedOrder.order_reference)}${selectedOrder.receipt_token ? `?token=${selectedOrder.receipt_token}` : ""}\n\nThank you for shopping with HerLuxBags!`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-[#1FA855] text-white px-3.5 py-1.5 font-medium hover:opacity-95"
                      >
                        Send Receipt on WhatsApp
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ORDER_STATUS_OPTIONS.filter(
                  (opt) => opt.value !== selectedOrder.status && opt.value !== "pending",
                ).map((opt) => {
                  const isCancel = opt.value === "cancelled";
                  if (selectedOrder.status === "cancelled") return null;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setPendingUpdate({
                          order: selectedOrder,
                          nextStatus: opt.value,
                          nextPayment:
                            opt.value === "delivered" ? "paid" : selectedOrder.payment_status,
                          deductStock: !isCancel && !selectedOrder.stock_deducted,
                        })
                      }
                      className={
                        isCancel
                          ? "rounded-full border border-red-300 text-red-700 px-4 py-2 font-sans text-xs font-medium hover:bg-red-50"
                          : opt.value === "confirmed"
                            ? "rounded-full bg-primary text-primary-foreground px-4 py-2 font-sans text-xs font-medium hover:opacity-90"
                            : "rounded-full border border-border bg-background text-foreground px-4 py-2 font-sans text-xs font-medium hover:bg-muted"
                      }
                    >
                      {isCancel ? "Cancel Order" : `Mark ${opt.label}`}
                    </button>
                  );
                })}
              </div>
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
