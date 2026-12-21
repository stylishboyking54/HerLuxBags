"use client";

import Link from "next/link";
import { useState } from "react";
import { formatPrice } from "@/lib/format";

export interface InventoryProductRow {
  id: string;
  name: string;
  sku: string;
  category: string | null;
  price: number | string;
  stock_quantity: number;
  /** Units committed to live purchase requests that have not been confirmed. */
  reserved_quantity: number;
  published: boolean;
}

export interface InventoryMovementRow {
  id: string;
  product_id: string;
  quantity: number;
  movement_type: string;
  reason: string | null;
  created_at: string;
  products?: { name: string; sku: string } | { name: string; sku: string }[] | null;
}

export function InventoryManager({
  initialProducts,
  initialMovements,
}: {
  initialProducts: InventoryProductRow[];
  initialMovements: InventoryMovementRow[];
}) {
  const [products, setProducts] = useState<InventoryProductRow[]>(initialProducts);
  const [movements, setMovements] = useState<InventoryMovementRow[]>(initialMovements);
  const [filter, setFilter] = useState<"all" | "low" | "sold_out">("all");
  const [selectedProductId, setSelectedProductId] = useState(initialProducts[0]?.id ?? "");
  const [movementType, setMovementType] = useState("restock");
  const [quantity, setQuantity] = useState("5");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Availability is what the storefront gates "Add to bag" on: on-hand minus
  // units live requests are holding. Filtering the dashboard on the raw count
  // would show a bag as buyable that no shopper can actually order.
  const availableOf = (p: InventoryProductRow) =>
    Math.max(0, p.stock_quantity - (p.reserved_quantity ?? 0));

  const filteredProducts = products.filter((p) => {
    const available = availableOf(p);
    if (filter === "low") return available > 0 && available <= 5;
    if (filter === "sold_out") return available === 0;
    return true;
  });

  const handleMovementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: selectedProductId,
          movement_type: movementType,
          quantity: Number(quantity),
          reason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to update inventory.");
        setSubmitting(false);
        return;
      }

      // Reload latest inventory state
      const refresh = await fetch("/api/admin/inventory");
      if (refresh.ok) {
        const latest = await refresh.json();
        setProducts(latest.products ?? []);
        setMovements(latest.movements ?? []);
      }

      setFeedback("Inventory updated and movement logged.");
      setReason("");
    } catch {
      setError("Network error while recording stock movement.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-accent">
          Stock Ledger
        </p>
        <h1 className="font-serif text-3xl text-foreground">Inventory Management</h1>
      </div>

      {/* Stock Adjustment Form */}
      <form
        onSubmit={handleMovementSubmit}
        className="rounded-xl border border-border bg-card p-6 space-y-4"
      >
        <h2 className="font-serif text-xl text-foreground">Record Stock Movement</h2>

        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 font-sans text-xs text-red-700">
            {error}
          </div>
        ) : null}
        {feedback ? (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 font-sans text-xs text-emerald-800">
            {feedback}
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4 space-y-1">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Product
            </label>
            <select
              required
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-sans text-sm"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({availableOf(p)} available)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Type
            </label>
            <select
              value={movementType}
              onChange={(e) => setMovementType(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-sans text-sm"
            >
              <option value="restock">Restock (+)</option>
              <option value="return">Return (+)</option>
              <option value="adjust">Adjustment (+/-)</option>
              <option value="damage">Damage (-)</option>
              <option value="sale">Manual Sale (-)</option>
            </select>
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Quantity (+/-)
            </label>
            <input
              type="number"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-sans text-sm"
            />
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Reason / Note
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="New Accra boutique shipment"
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 font-sans text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || products.length === 0}
          className="rounded-full bg-primary text-primary-foreground px-6 py-2.5 font-sans text-xs font-medium tracking-[0.12em] uppercase hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? "Updating Stock…" : "Apply Stock Movement"}
        </button>
      </form>

      {/* Current Stock Levels */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl text-foreground">Current Stock Levels</h2>
          <div className="flex gap-2">
            {(["all", "low", "sold_out"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-3.5 py-1.5 font-sans text-xs font-medium ${
                  filter === key
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-foreground"
                }`}
              >
                {key === "all" ? "All" : key === "low" ? "Low Stock" : "Sold Out"}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/50 font-sans text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">On Hand</th>
                  <th className="py-3 px-4 text-right">Reserved</th>
                  <th className="py-3 px-4 text-right">Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-sans text-sm">
                {filteredProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="py-3 px-4">
                      <Link href={`/admin/products/${p.id}`} className="font-medium hover:text-accent">
                        {p.name}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground">{p.sku}</td>
                    <td className="py-3 px-4 text-right">{formatPrice(Number(p.price))}</td>
                    <td className="py-3 px-4 text-right">{p.stock_quantity}</td>
                    <td className="py-3 px-4 text-right text-muted-foreground">
                      {p.reserved_quantity > 0 ? p.reserved_quantity : "—"}
                    </td>
                    <td className="py-3 px-4 text-right font-medium">{availableOf(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Movement Audit Log */}
      <div className="space-y-3">
        <h2 className="font-serif text-xl text-foreground">Recent Stock Movements</h2>
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/50 font-sans text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Delta</th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-sans text-sm">
                {movements.map((m) => {
                  const prod = Array.isArray(m.products) ? m.products[0] : m.products;
                  return (
                    <tr key={m.id}>
                      <td className="py-3 px-4 font-medium">
                        {prod?.name || m.product_id.slice(0, 8)}
                      </td>
                      <td className="py-3 px-4 capitalize text-muted-foreground">
                        {m.movement_type}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-medium ${
                          m.quantity > 0 ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground">
                        {m.reason || "—"}
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-muted-foreground">
                        {new Date(m.created_at).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
                {movements.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                      No inventory movements recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
