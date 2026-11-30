"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { formatPrice } from "@/lib/format";

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string | null;
  category: string | null;
  price: number | string;
  stock_quantity: number;
  sku: string;
  published: boolean;
  featured: boolean;
  product_images?: { id: string; url: string; alt_text: string | null; sort_order: number }[];
}

export function ProductsManager({
  initialProducts,
}: {
  initialProducts: AdminProductRow[];
}) {
  const [products, setProducts] = useState<AdminProductRow[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminProductRow | null>(null);

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q);

    const matchesCategory =
      categoryFilter === "all" || p.category === categoryFilter;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "published" && p.published) ||
      (statusFilter === "hidden" && !p.published) ||
      (statusFilter === "featured" && p.featured) ||
      (statusFilter === "sold_out" && p.stock_quantity === 0) ||
      (statusFilter === "low_stock" && p.stock_quantity > 0 && p.stock_quantity <= 5);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const toggleFlag = async (
    product: AdminProductRow,
    field: "published" | "featured",
  ) => {
    setBusyId(product.id);
    setFeedback(null);
    const nextValue = !product[field];

    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextValue }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Update failed.");
        return;
      }

      setProducts((prev) =>
        prev.map((item) =>
          item.id === product.id ? { ...item, [field]: nextValue } : item,
        ),
      );
    } catch {
      setFeedback("Network error while updating product.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setFeedback(null);

    try {
      const res = await fetch(`/api/admin/products/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Could not delete product.");
        return;
      }
      setProducts((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      setFeedback("Network error while deleting product.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/products/seed", { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Import failed.");
        return;
      }
      const listRes = await fetch("/api/admin/products");
      if (listRes.ok) {
        setProducts(await listRes.json());
      }
      setFeedback(
        json.importedCount > 0
          ? `Imported ${json.importedCount} curated demo piece(s) into Supabase.`
          : "All demo pieces are already present in the database.",
      );
    } catch {
      setFeedback("Network error while importing demo catalog.");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-accent">
            Catalog Management
          </p>
          <h1 className="font-serif text-3xl text-foreground">Products</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedDemo}
            className="rounded-full border border-border bg-card px-4 py-2.5 font-sans text-xs font-medium hover:bg-muted disabled:opacity-50"
          >
            {seeding ? "Importing…" : "Import Demo Catalog"}
          </button>
          <Link
            href="/admin/products/new"
            className="rounded-full bg-primary text-primary-foreground px-5 py-2.5 font-sans text-xs font-medium tracking-[0.12em] uppercase hover:opacity-90"
          >
            + New Product
          </Link>
        </div>
      </div>

      {feedback ? (
        <div className="rounded-lg border border-border bg-card px-4 py-3 font-sans text-xs text-foreground">
          {feedback}
        </div>
      ) : null}

      {/* Search & Filters */}
      <div className="rounded-xl border border-border bg-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product name or SKU…"
          className="md:col-span-6 rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm focus:border-accent focus:outline-none"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="md:col-span-3 rounded-lg border border-border bg-background px-3 py-2 font-sans text-sm"
        >
          <option value="all">All Categories</option>
          <option value="handbags">Handbags</option>
          <option value="shoes">Shoes</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="md:col-span-3 rounded-lg border border-border bg-background px-3 py-2 font-sans text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
          <option value="featured">Featured</option>
          <option value="low_stock">Low Stock (&le; 5)</option>
          <option value="sold_out">Sold Out</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-muted/50 font-sans text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Price</th>
                <th className="py-3.5 px-4 text-right">Stock</th>
                <th className="py-3.5 px-4 text-center">Published</th>
                <th className="py-3.5 px-4 text-center">Featured</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-sans text-sm">
              {filtered.map((product) => {
                const cover = [...(product.product_images ?? [])].sort(
                  (a, b) => a.sort_order - b.sort_order,
                )[0];
                const isBusy = busyId === product.id;

                return (
                  <tr key={product.id} className="hover:bg-muted/30">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 rounded-lg overflow-hidden bg-muted border border-border shrink-0">
                          {cover ? (
                            <Image
                              src={cover.url}
                              alt={cover.alt_text || product.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${product.id}`}
                            className="font-medium text-foreground hover:text-accent block truncate"
                          >
                            {product.name}
                          </Link>
                          <span className="text-xs text-muted-foreground">{product.sku}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 capitalize text-muted-foreground">
                      {product.category || "handbags"}
                    </td>
                    <td className="py-3 px-4 text-right font-medium">
                      {formatPrice(Number(product.price))}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          product.stock_quantity === 0
                            ? "bg-red-100 text-red-800"
                            : product.stock_quantity <= 5
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {product.stock_quantity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleFlag(product, "published")}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          product.published
                            ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                            : "bg-muted text-muted-foreground hover:bg-border"
                        }`}
                      >
                        {product.published ? "Published" : "Hidden"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleFlag(product, "featured")}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          product.featured
                            ? "bg-accent/20 text-foreground border border-accent"
                            : "bg-muted text-muted-foreground hover:bg-border"
                        }`}
                      >
                        {product.featured ? "Featured" : "Standard"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="text-xs font-medium text-accent hover:underline"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(product)}
                        className="text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center text-sm text-muted-foreground">
                    No matching products found. Create a new product or import the demo catalog above.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        description={`Are you sure you want to permanently delete "${deleteTarget?.name}" (${deleteTarget?.sku})? If this piece appears on past orders, hide it instead.`}
        confirmLabel="Delete Product"
        destructive
        loading={Boolean(deleteTarget && busyId === deleteTarget.id)}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
