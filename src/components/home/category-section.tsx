import Image from "next/image";
import Link from "next/link";
import { CATEGORY_ITEMS } from "@/data/homepage";
import { getPublishedProducts } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";

/**
 * Handbags and Shoes category spotlight with live counts & images from Supabase.
 */
export async function CategorySection() {
  const products = await getPublishedProducts();
  const handbags = products.filter((p) => p.category === "handbags");
  const shoes = products.filter((p) => p.category === "shoes");

  const dynamicCategories = CATEGORY_ITEMS.map((cat) => {
    const list = cat.id === "handbags" ? handbags : shoes;
    const countLabel = `${list.length} ${list.length === 1 ? "piece" : "pieces"}`;
    const latestImg = list[0]?.imageSrc || cat.imageSrc;
    const latestAlt = list[0]?.imageAlt || cat.imageAlt;
    return {
      ...cat,
      eyebrow: countLabel,
      imageSrc: latestImg,
      imageAlt: latestAlt,
    };
  });
  return (
    <section
      id="collections"
      aria-labelledby="categories-heading"
      className="bg-background py-8"
    >
      <Container>
        <Reveal>
          <SectionHeading
            headingId="categories-heading"
            eyebrow="Two obsessions"
            title="Handbags & shoes, nothing else."
            action={
              <Link
                href="/shop"
                className="font-sans text-sm font-medium text-foreground underline underline-offset-8 decoration-accent decoration-2 whitespace-nowrap hover:text-accent transition-colors"
              >
                Shop all
              </Link>
            }
          />
        </Reveal>

        <div className="grid md:grid-cols-2 gap-5 mt-6">
          {dynamicCategories.map((category, index) => (
            <Reveal key={category.id} delayMs={index * 100}>
              <Link
                href={category.href}
                className="group relative rounded-lg overflow-hidden bg-card border border-border min-h-[280px] sm:min-h-[320px] lg:min-h-[360px] flex focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                <Image
                  src={category.imageSrc}
                  alt={category.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-espresso/75 via-transparent to-transparent"
                />

                <div className="relative mt-auto p-5 sm:p-6 w-full flex items-end justify-between gap-4">
                  <div>
                    <p className="font-sans text-[11px] tracking-[0.24em] uppercase text-cream-deep">
                      {category.eyebrow}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl text-white mt-1">
                      {category.title}
                    </h3>
                  </div>

                  <span className="bg-background text-foreground rounded-full px-5 py-2.5 font-sans text-xs sm:text-sm font-medium whitespace-nowrap transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                    Shop {category.title.toLowerCase()}
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
