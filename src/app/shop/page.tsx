import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { ShopCatalog, type ShopFilterKey } from "@/components/shop/shop-catalog";
import { getPublishedProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shop All — HerLuxBags",
  description:
    "Browse curated luxury handbags and sculpted shoes at HerLuxBags. Accra-based boutique with nationwide delivery across Ghana and digital receipts.",
};

function resolveInitialFilter(params: {
  category?: string;
  filter?: string;
}): ShopFilterKey {
  if (params.category === "handbags") return "handbags";
  if (params.category === "shoes") return "shoes";
  if (params.filter === "new") return "new";
  return "all";
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; filter?: string }>;
}) {
  const [resolved, products] = await Promise.all([
    searchParams,
    getPublishedProducts(),
  ]);
  const initialFilter = resolveInitialFilter(resolved);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <ShopCatalog initialFilter={initialFilter} products={products} />
      </main>
      <Footer />
    </div>
  );
}
