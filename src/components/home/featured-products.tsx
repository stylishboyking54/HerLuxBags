import Link from "next/link";
import { Container } from "@/components/ui/container";
import { ProductCard } from "@/components/ui/product-card";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { getPublishedProducts } from "@/lib/catalog";

/**
 * Featured products grid matching @screens/home.jsx ("Most loved / Featured this week").
 */
export async function FeaturedProducts() {
  const allProducts = await getPublishedProducts();
  const featured = allProducts.filter((p) => p.featured).slice(0, 4);
  const displayProducts = featured.length > 0 ? featured : allProducts.slice(0, 4);

  return (
    <section
      id="featured"
      aria-labelledby="featured-heading"
      className="bg-background py-10 lg:py-12"
    >
      <Container>
        <Reveal>
          <SectionHeading
            headingId="featured-heading"
            eyebrow="Most loved"
            title="Featured this week"
            action={
              <Link
                href="/shop"
                className="font-sans text-sm font-medium text-foreground underline underline-offset-8 decoration-accent decoration-2 whitespace-nowrap hover:text-accent transition-colors"
              >
                View all
              </Link>
            }
          />
        </Reveal>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 lg:gap-4 mt-6">
          {displayProducts.map((product, index) => (
            <Reveal key={product.id} delayMs={index * 70}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
