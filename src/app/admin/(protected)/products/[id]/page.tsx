import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { requireAdminPage } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;

  const { data: product, error } = await supabaseAdmin
    .from("products")
    .select(
      "id, name, slug, subtitle, description, category, price, compare_at_price, stock_quantity, sku, colors, sizes, badge, material, dimensions, hardware, is_new_arrival, published, featured, product_images(url, alt_text, sort_order)",
    )
    .eq("id", id)
    .single();

  if (error || !product) {
    notFound();
  }

  const images = [...(product.product_images ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((img) => ({
      url: img.url,
      alt_text: img.alt_text ?? product.name,
    }));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-accent">
          Edit Piece · {product.sku}
        </p>
        <h1 className="font-serif text-3xl text-foreground">{product.name}</h1>
      </div>

      <ProductForm
        mode="edit"
        initial={{
          id: product.id,
          name: product.name,
          slug: product.slug ?? "",
          subtitle: product.subtitle ?? "",
          description: product.description ?? "",
          category: product.category === "shoes" ? "shoes" : "handbags",
          price: String(product.price),
          compare_at_price: product.compare_at_price ? String(product.compare_at_price) : "",
          stock_quantity: String(product.stock_quantity),
          sku: product.sku,
          colors: Array.isArray(product.colors) ? product.colors.map(String) : [],
          sizes: Array.isArray(product.sizes) ? product.sizes.map(String) : [],
          badge: product.badge ?? "",
          material: product.material ?? "",
          dimensions: product.dimensions ?? "",
          hardware: product.hardware ?? "",
          is_new_arrival: Boolean(product.is_new_arrival),
          published: Boolean(product.published),
          featured: Boolean(product.featured),
          images,
        }}
      />
    </div>
  );
}
