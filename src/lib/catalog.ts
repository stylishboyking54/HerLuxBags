import { DEMO_PRODUCTS } from "@/data/homepage";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import type { Product, ProductCategory } from "@/types/store";

interface DbProductRow {
  id: string;
  name: string;
  slug: string | null;
  subtitle: string | null;
  description: string | null;
  category: string | null;
  price: number | string;
  compare_at_price: number | string | null;
  stock_quantity: number;
  sku: string;
  colors: unknown;
  sizes: unknown;
  badge: string | null;
  material: string | null;
  dimensions: string | null;
  hardware: string | null;
  is_new_arrival: boolean | null;
  published: boolean;
  featured: boolean;
  product_images?: { url: string; alt_text: string | null; sort_order: number }[];
}

function mapDbProduct(row: DbProductRow): Product {
  const images = [...(row.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const primaryImage = images[0]?.url || "/images/product-bag-aurelia.jpg";
  const category: ProductCategory = row.category === "shoes" ? "shoes" : "handbags";
  const colors = Array.isArray(row.colors)
    ? row.colors.filter((c): c is string => typeof c === "string")
    : [];
  const sizes = Array.isArray(row.sizes)
    ? row.sizes.filter((s): s is string => typeof s === "string")
    : [];

  return {
    id: row.id,
    slug: row.slug || row.id,
    sku: row.sku,
    name: row.name,
    subtitle: row.subtitle || `${category === "handbags" ? "Luxury Handbag" : "Sculpted Footwear"} · ${row.sku}`,
    description: row.description || "",
    category,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    imageSrc: primaryImage,
    imageAlt: images[0]?.alt_text || row.name,
    gallery: images.map((img) => ({ url: img.url, alt: img.alt_text || row.name })),
    badge: (row.badge as Product["badge"]) || (row.stock_quantity > 0 && row.stock_quantity <= 3 ? "Low stock" : undefined),
    colorOptions: colors.length > 0 ? colors : ["#24211F"],
    sizes,
    stockQuantity: row.stock_quantity,
    featured: row.featured,
    isNewArrival: Boolean(row.is_new_arrival),
    material: row.material ?? undefined,
    dimensions: row.dimensions ?? undefined,
    hardware: row.hardware ?? undefined,
  };
}

/**
 * Fetches published products from Supabase for the public storefront.
 * Falls back cleanly to DEMO_PRODUCTS if Supabase tables are not initialized yet.
 */
export async function getPublishedProducts(): Promise<Product[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return DEMO_PRODUCTS;
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select(
        "id, name, slug, subtitle, description, category, price, compare_at_price, stock_quantity, sku, colors, sizes, badge, material, dimensions, hardware, is_new_arrival, published, featured, product_images(url, alt_text, sort_order)",
      )
      .eq("published", true)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (error || !data || data.length === 0) {
      return DEMO_PRODUCTS;
    }

    return (data as DbProductRow[]).map(mapDbProduct);
  } catch {
    return DEMO_PRODUCTS;
  }
}

export async function getPublishedProductBySlug(slug: string): Promise<Product | null> {
  const products = await getPublishedProducts();
  return products.find((p) => p.slug === slug || p.id === slug) ?? null;
}
