"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export interface ProductImageDraft {
  url: string;
  alt_text: string;
}

export interface ProductFormData {
  id?: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  category: "handbags" | "shoes";
  price: string;
  compare_at_price: string;
  stock_quantity: string;
  sku: string;
  colors: string[];
  sizes: string[];
  badge: string;
  material: string;
  dimensions: string;
  hardware: string;
  is_new_arrival: boolean;
  published: boolean;
  featured: boolean;
  images: ProductImageDraft[];
}

const PRESET_COLORS = [
  { label: "Warm Ivory", hex: "#F5F0E8" },
  { label: "Champagne", hex: "#D5C0A3" },
  { label: "Soft Gold", hex: "#B89A70" },
  { label: "Espresso", hex: "#24211F" },
  { label: "Cognac", hex: "#8B5A2B" },
];

const PRESET_SHOE_SIZES = ["EU 37", "EU 38", "EU 39", "EU 40", "EU 41", "EU 42"];

export function ProductForm({
  mode,
  initial,
}: {
  mode: "create" | "edit";
  initial?: Partial<ProductFormData>;
}) {
  const router = useRouter();
  const [form, setForm] = useState<ProductFormData>({
    id: initial?.id,
    name: initial?.name ?? "",
    slug: initial?.slug ?? "",
    subtitle: initial?.subtitle ?? "",
    description: initial?.description ?? "",
    category: initial?.category === "shoes" ? "shoes" : "handbags",
    price: initial?.price ?? "",
    compare_at_price: initial?.compare_at_price ?? "",
    stock_quantity: initial?.stock_quantity ?? "10",
    sku: initial?.sku ?? "",
    colors: initial?.colors ?? ["#24211F"],
    sizes: initial?.sizes ?? [],
    badge: initial?.badge ?? "",
    material: initial?.material ?? "",
    dimensions: initial?.dimensions ?? "",
    hardware: initial?.hardware ?? "",
    is_new_arrival: initial?.is_new_arrival ?? false,
    published: initial?.published ?? true,
    featured: initial?.featured ?? false,
    images: initial?.images ?? [],
  });

  const [customColor, setCustomColor] = useState("#24211F");
  const [customSize, setCustomSize] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const toggleColor = (hex: string) => {
    setForm((prev) => ({
      ...prev,
      colors: prev.colors.includes(hex)
        ? prev.colors.filter((c) => c !== hex)
        : [...prev.colors, hex],
    }));
  };

  const toggleSize = (size: string) => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.includes(size)
        ? prev.sizes.filter((s) => s !== size)
        : [...prev.sizes, size],
    }));
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    setError(null);

    try {
      const fd = new FormData();
      Array.from(files).forEach((file) => fd.append("files", file));

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Image upload failed.");
        return;
      }

      const uploaded = (json.uploaded ?? []) as { url: string }[];
      setForm((prev) => ({
        ...prev,
        images: [
          ...prev.images,
          ...uploaded.map((u) => ({ url: u.url, alt_text: prev.name || "Product photo" })),
        ],
      }));
    } catch {
      setError("Failed to upload images.");
    } finally {
      setUploadingImages(false);
    }
  };

  const addImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, { url: trimmed, alt_text: prev.name || "Product photo" }],
    }));
    setImageUrlInput("");
  };

  const removeImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const endpoint =
        mode === "create" ? "/api/admin/products" : `/api/admin/products/${form.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          slug: form.slug || undefined,
          subtitle: form.subtitle,
          description: form.description,
          category: form.category,
          price: Number(form.price),
          compare_at_price: form.compare_at_price ? Number(form.compare_at_price) : null,
          stock_quantity: Number(form.stock_quantity),
          sku: form.sku,
          colors: form.colors,
          sizes: form.sizes,
          badge: form.badge,
          material: form.material,
          dimensions: form.dimensions,
          hardware: form.hardware,
          is_new_arrival: form.is_new_arrival,
          published: form.published,
          featured: form.featured,
          images: form.images,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Unable to save product.");
        setSaving(false);
        return;
      }

      if (mode === "create") {
        router.push("/admin/products");
        router.refresh();
      } else {
        setSuccess("Product changes saved.");
        router.refresh();
        setSaving(false);
      }
    } catch {
      setError("Network error while saving product.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error ? (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-xs text-red-700">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 font-sans text-xs text-emerald-800">
          {success}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="font-serif text-xl text-foreground">Core Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                  Product Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Aurelia Top-Handle Tote"
                  className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                  SKU *
                </label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm((p) => ({ ...p, sku: e.target.value }))}
                  placeholder="HLB-BAG-001"
                  className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm uppercase focus:border-accent focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                  URL Slug (optional)
                </label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="auto-generated-from-name"
                  className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                  Subtitle / Short Tagline
                </label>
                <input
                  value={form.subtitle}
                  onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                  placeholder="Pebbled ivory calfskin · brushed soft-gold clasp"
                  className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                  Description
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe craftsmanship, silhouette, and daily styling..."
                  className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Product Images */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl text-foreground">Product Images</h2>
                <p className="font-sans text-xs text-muted-foreground">
                  Upload multiple photos to Supabase Storage or paste image URLs. First image is the cover.
                </p>
              </div>
              <label className="cursor-pointer rounded-full bg-primary text-primary-foreground px-4 py-2 font-sans text-xs font-medium hover:opacity-90">
                {uploadingImages ? "Uploading…" : "Upload Images"}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={uploadingImages}
                  onChange={(e) => handleUploadFiles(e.target.files)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                placeholder="Or add image URL / local path (e.g. /images/product-bag-aurelia.jpg)"
                className="flex-1 rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={addImageUrl}
                className="rounded-full border border-border px-4 py-2 font-sans text-xs font-medium hover:bg-muted"
              >
                Add URL
              </button>
            </div>

            {form.images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {form.images.map((img, index) => (
                  <div
                    key={`${img.url}-${index}`}
                    className="group relative rounded-lg border border-border bg-muted overflow-hidden"
                  >
                    <div className="relative aspect-square w-full">
                      <Image
                        src={img.url}
                        alt={img.alt_text || form.name || "Preview"}
                        fill
                        sizes="180px"
                        className="object-cover"
                      />
                    </div>
                    <div className="p-2 bg-card border-t border-border flex items-center justify-between gap-1">
                      <span className="font-sans text-[10px] uppercase tracking-wider text-muted-foreground">
                        {index === 0 ? "Cover" : `Photo ${index + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="font-sans text-[11px] text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-border py-8 text-center font-sans text-xs text-muted-foreground">
                No images added yet. Upload files above or add an image path.
              </div>
            )}
          </div>

          {/* Craftsmanship & Attributes */}
          <div className="rounded-xl border border-border bg-card p-6 space-y-5">
            <h2 className="font-serif text-xl text-foreground">Finishes, Sizes &amp; Specs</h2>

            <div className="space-y-2">
              <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                Color Swatches
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_COLORS.map((preset) => {
                  const active = form.colors.includes(preset.hex);
                  return (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => toggleColor(preset.hex)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-sans text-xs ${
                        active ? "border-foreground bg-muted font-medium" : "border-border bg-background"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-border"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
                <div className="inline-flex items-center gap-1.5 pl-2">
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    className="h-8 w-8 rounded border border-border cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!form.colors.includes(customColor)) {
                        toggleColor(customColor);
                      }
                    }}
                    className="rounded-full border border-border px-3 py-1 font-sans text-xs hover:bg-muted"
                  >
                    + Add hex
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-foreground">
                Sizes (primarily for footwear)
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESET_SHOE_SIZES.map((s) => {
                  const active = form.sizes.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSize(s)}
                      className={`rounded-full px-3.5 py-1.5 font-sans text-xs ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-background text-foreground"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
                <div className="flex items-center gap-1.5">
                  <input
                    value={customSize}
                    onChange={(e) => setCustomSize(e.target.value)}
                    placeholder="Custom size"
                    className="w-28 rounded-full border border-border bg-background px-3 py-1 font-sans text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = customSize.trim();
                      if (trimmed && !form.sizes.includes(trimmed)) {
                        toggleSize(trimmed);
                        setCustomSize("");
                      }
                    }}
                    className="rounded-full border border-border px-3 py-1 font-sans text-xs hover:bg-muted"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                  Material
                </label>
                <input
                  value={form.material}
                  onChange={(e) => setForm((p) => ({ ...p, material: e.target.value }))}
                  placeholder="Full-grain calfskin"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-sans text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                  Dimensions / Heel
                </label>
                <input
                  value={form.dimensions}
                  onChange={(e) => setForm((p) => ({ ...p, dimensions: e.target.value }))}
                  placeholder="28 × 21 × 12 cm"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-sans text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                  Hardware
                </label>
                <input
                  value={form.hardware}
                  onChange={(e) => setForm((p) => ({ ...p, hardware: e.target.value }))}
                  placeholder="Brushed soft-gold clasp"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-sans text-sm"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="font-serif text-xl text-foreground">Pricing &amp; Inventory</h2>

            <div className="space-y-1.5">
              <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    category: e.target.value === "shoes" ? "shoes" : "handbags",
                  }))
                }
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm"
              >
                <option value="handbags">Handbags</option>
                <option value="shoes">Shoes</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                Price (GH₵) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.price}
                onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                placeholder="1850"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                Compare-at Price (GH₵)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.compare_at_price}
                onChange={(e) => setForm((p) => ({ ...p, compare_at_price: e.target.value }))}
                placeholder="Optional"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                Stock Quantity *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={form.stock_quantity}
                onChange={(e) => setForm((p) => ({ ...p, stock_quantity: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <h2 className="font-serif text-xl text-foreground">Visibility &amp; Merchandising</h2>

            <div className="space-y-1.5">
              <label className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                Badge
              </label>
              <select
                value={form.badge}
                onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm"
              >
                <option value="">None</option>
                <option value="Best seller">Best seller</option>
                <option value="New">New</option>
                <option value="Low stock">Low stock</option>
                <option value="Limited">Limited</option>
                <option value="Signature">Signature</option>
              </select>
            </div>

            <label className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-3 cursor-pointer">
              <div>
                <p className="font-sans text-sm font-medium text-foreground">Published</p>
                <p className="font-sans text-xs text-muted-foreground">Visible to shoppers</p>
              </div>
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((p) => ({ ...p, published: e.target.checked }))}
                className="h-4 w-4 accent-espresso"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-3 cursor-pointer">
              <div>
                <p className="font-sans text-sm font-medium text-foreground">Featured Piece</p>
                <p className="font-sans text-xs text-muted-foreground">Highlight on homepage</p>
              </div>
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((p) => ({ ...p, featured: e.target.checked }))}
                className="h-4 w-4 accent-espresso"
              />
            </label>

            <label className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-3 cursor-pointer">
              <div>
                <p className="font-sans text-sm font-medium text-foreground">New Arrival</p>
                <p className="font-sans text-xs text-muted-foreground">Include in new drops</p>
              </div>
              <input
                type="checkbox"
                checked={form.is_new_arrival}
                onChange={(e) => setForm((p) => ({ ...p, is_new_arrival: e.target.checked }))}
                className="h-4 w-4 accent-espresso"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-full bg-primary text-primary-foreground py-3 px-6 font-sans text-xs font-medium tracking-[0.16em] uppercase hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {saving
                ? "Saving Product…"
                : mode === "create"
                  ? "Create Product"
                  : "Save Product Changes"}
            </button>
            <Link
              href="/admin/products"
              className="w-full text-center rounded-full border border-border bg-card py-2.5 px-6 font-sans text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              Back to Products
            </Link>
          </div>
        </div>
      </div>
    </form>
  );
}
