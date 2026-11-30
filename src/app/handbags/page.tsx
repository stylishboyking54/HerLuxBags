// Handbags category page – renders the shop catalog filtered to handbags
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { ShopCatalog } from "@/components/shop/shop-catalog";
import { getPublishedProducts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Handbags — HerLuxBags",
  description: "Browse our curated collection of luxury handbags, handcrafted in Accra and delivered across Ghana.",
};

export default async function HandbagsPage() {
  const products = await getPublishedProducts();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <ShopCatalog initialFilter="handbags" products={products} />
      </main>
      <Footer />
    </div>
  );
}
