import { ProductsManager, type AdminProductRow } from "@/components/admin/products-manager";
import { requireAdminPage } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdminPage();

  const { data } = await supabaseAdmin
    .from("products")
    .select(
      "id, name, slug, category, price, stock_quantity, sku, published, featured, product_images(id, url, alt_text, sort_order)",
    )
    .order("created_at", { ascending: false });

  return <ProductsManager initialProducts={(data ?? []) as AdminProductRow[]} />;
}
