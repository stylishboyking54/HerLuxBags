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
  /** Units committed to live purchase requests that have not been confirmed. */
  reserved_quantity: number | null;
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

/** Raised when the catalog cannot be read, so a page never renders invented prices. */
export class CatalogUnavailableError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "CatalogUnavailableError";
  }
}

// Postgres/PostgREST codes for a table that does not exist yet. These are the
// only failures that mean "not seeded", as opposed to "the database is down".
const UNINITIALIZED_CODES = new Set([
  "42P01", // undefined_table
  "PGRST205", // schema cache miss for the relation
  "PGRST202", // table not found in schema cache
]);

/**
 * What a shopper may actually buy right now: the admin's physical on-hand count
 * minus units already committed to live requests (products.reserved_quantity,
 * held by place_herlux_order until an order is confirmed, cancelled, released,
 * or expires).
 *
 * Clamped at zero because reserved_quantity is deliberately allowed to exceed
 * stock_quantity: the admin sets stock, and lowering it below outstanding holds
 * has to succeed rather than be refused. That shortfall is real — it is stock
 * the shop still owes on confirmed orders — but it must never surface as a
 * negative count on a product page.
 */
function availableQuantity(row: DbProductRow): number {
  return Math.max(0, (row.stock_quantity ?? 0) - (row.reserved_quantity ?? 0));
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
  const available = availableQuantity(row);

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
    badge: (row.badge as Product["badge"]) || (available > 0 && available <= 3 ? "Low stock" : undefined),
    colorOptions: colors.length > 0 ? colors : ["#24211F"],
    sizes,
    // Availability, not on-hand: this is the number the storefront gates "Add to
    // bag" and the sold-out pill on, and the ceiling the quantity stepper uses.
    stockQuantity: available,
    featured: row.featured,
    isNewArrival: Boolean(row.is_new_arrival),
    material: row.material ?? undefined,
    dimensions: row.dimensions ?? undefined,
    hardware: row.hardware ?? undefined,
  };
}

const PRODUCT_SELECT =
  "id, name, slug, subtitle, description, category, price, compare_at_price, stock_quantity, reserved_quantity, sku, colors, sizes, badge, material, dimensions, hardware, is_new_arrival, published, featured, product_images(url, alt_text, sort_order)";

const PRODUCT_SELECT_LEGACY =
  "id, name, slug, subtitle, description, category, price, compare_at_price, stock_quantity, sku, colors, sizes, badge, material, dimensions, hardware, is_new_arrival, published, featured, product_images(url, alt_text, sort_order)";

const MISSING_COLUMN_CODES = new Set(["42703", "PGRST204"]);

/**
 * Fetches published products from Supabase for the public storefront.
 *
 * Demo products stand in only while Supabase is not configured at all, or the
 * products table has not been created yet. A genuine failure throws instead:
 * rendering sample inventory during an outage would show customers prices and
 * stock levels that do not exist, and those items would then fail at checkout.
 * A catalog that is configured but empty returns [], which pages present as
 * an empty state rather than as fabricated stock.
 *
 * Product.stockQuantity on the returned rows is buyable availability
 * (on-hand minus live holds), not the warehouse count. The admin dashboard
 * reads stock_quantity directly through its own route and still sees on-hand.
 */
export async function getPublishedProducts(): Promise<Product[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return DEMO_PRODUCTS;
  }

  const initial = await supabaseAdmin
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("published", true)
    .order("featured", { ascending: false })
    .order("created_at", { ascending: false });

  let data = initial.data as DbProductRow[] | null;
  let error = initial.error;

  if (error && MISSING_COLUMN_CODES.has((error as { code?: string }).code ?? "")) {
    const legacy = await supabaseAdmin
      .from("products")
      .select(PRODUCT_SELECT_LEGACY)
      .eq("published", true)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });
    data =
      (legacy.data as unknown as DbProductRow[] | null)?.map((row) => ({
        ...row,
        reserved_quantity: 0,
      })) ?? null;
    error = legacy.error;
  }

  if (error) {
    const code = (error as { code?: string }).code;
    if (code && UNINITIALIZED_CODES.has(code)) {
      return DEMO_PRODUCTS;
    }
    throw new CatalogUnavailableError(
      "The product catalog could not be read from the database.",
      { cause: error },
    );
  }

  if (!data || data.length === 0) {
    return [];
  }

  return (data as DbProductRow[]).map(mapDbProduct);
}

export async function getPublishedProductBySlug(slug: string): Promise<Product | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return DEMO_PRODUCTS.find((p) => p.slug === slug || p.id === slug) ?? null;
  }

  // Scoped to one row: loading the entire catalog to find a single product
  // costs one round trip per additional product in the store.
  const initial = await supabaseAdmin
    .from("products")
    .select(PRODUCT_SELECT)
    .or(`slug.eq.${slug},id.eq.${slug}`)
    .eq("published", true)
    .maybeSingle();

  let data = initial.data as DbProductRow | null;
  let error = initial.error;

  if (error && MISSING_COLUMN_CODES.has((error as { code?: string }).code ?? "")) {
    const legacy = await supabaseAdmin
      .from("products")
      .select(PRODUCT_SELECT_LEGACY)
      .or(`slug.eq.${slug},id.eq.${slug}`)
      .eq("published", true)
      .maybeSingle();
    data = legacy.data
      ? { ...(legacy.data as unknown as DbProductRow), reserved_quantity: 0 }
      : null;
    error = legacy.error;
  }

  if (error) {
    const code = (error as { code?: string }).code;
    if (code && UNINITIALIZED_CODES.has(code)) {
      return DEMO_PRODUCTS.find((p) => p.slug === slug || p.id === slug) ?? null;
    }
    throw new CatalogUnavailableError(
      "The product catalog could not be read from the database.",
      { cause: error },
    );
  }

  return data ? mapDbProduct(data as DbProductRow) : null;
}