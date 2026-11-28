import Image from "next/image";
import Link from "next/link";
import { NEW_ARRIVAL_PAIRINGS, NEW_ARRIVAL_SPOTLIGHT } from "@/data/homepage";
import { formatPrice } from "@/lib/format";
import { Container } from "@/components/ui/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";

export function NewArrivals() {
  return (
    <section
      id="new-arrivals"
      aria-labelledby="new-arrivals-heading"
      className="bg-card border-y border-border py-10 lg:py-14"
    >
      <Container className="space-y-8">
        <Reveal>
          <SectionHeading
            headingId="new-arrivals-heading"
            eyebrow="Just landed"
            title="New arrivals"
            description="Small-batch silhouettes unveiled first on HerLuxBags WhatsApp Status and TikTok style edits."
            action={
              <Link
                href="/shop?filter=new"
                className="font-sans text-sm font-medium text-foreground underline underline-offset-8 decoration-accent decoration-2 whitespace-nowrap hover:text-accent transition-colors"
              >
                Explore new in
              </Link>
            }
          />
        </Reveal>

        <Reveal delayMs={80}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Spotlight image */}
          <div className="lg:col-span-4">
            <Link
              href={`/products/${NEW_ARRIVAL_SPOTLIGHT.slug}`}
              className="group relative block aspect-square w-full max-w-[340px] mx-auto lg:max-w-none overflow-hidden rounded-xl bg-muted"
            >
              <Image
                src={NEW_ARRIVAL_SPOTLIGHT.imageSrc}
                alt={NEW_ARRIVAL_SPOTLIGHT.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
              <span className="absolute top-3 left-3 bg-primary text-primary-foreground rounded-full px-3 py-1 font-sans text-[10px] font-medium uppercase tracking-[0.2em]">
                {NEW_ARRIVAL_SPOTLIGHT.badge}
              </span>
            </Link>
          </div>

          {/* Details + pairings */}
          <div className="space-y-5 lg:col-span-8">
            <div className="space-y-3">
              <p className="font-sans text-[11px] font-medium uppercase tracking-[0.24em] text-accent">
                Autumn Capsule · Feature Release
              </p>
              <h3 className="font-serif text-2xl sm:text-3xl text-foreground leading-tight">
                {NEW_ARRIVAL_SPOTLIGHT.name}
              </h3>
              <p className="font-serif text-xl text-foreground">
                {formatPrice(NEW_ARRIVAL_SPOTLIGHT.price)}
              </p>
              <p className="font-sans text-sm sm:text-base leading-relaxed text-muted-foreground">
                {NEW_ARRIVAL_SPOTLIGHT.subtitle}
              </p>

              <div className="flex items-center gap-3 pt-1">
                <span className="font-sans text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">
                  Palette
                </span>
                <div className="flex items-center gap-2">
                  {NEW_ARRIVAL_SPOTLIGHT.colorOptions.map((hex) => (
                    <span
                      key={hex}
                      aria-hidden="true"
                      className="h-3.5 w-3.5 rounded-full border border-border"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={`/products/${NEW_ARRIVAL_SPOTLIGHT.slug}`}
                  className="group inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-full px-6 py-3 font-sans text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  View piece
                  <ArrowRightIcon className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <a
                  href="#social"
                  className="inline-flex items-center gap-2 border border-foreground rounded-full px-6 py-3 font-sans text-xs sm:text-sm font-medium text-foreground hover:bg-foreground hover:text-primary-foreground transition-colors"
                >
                  Inquire on WhatsApp
                </a>
              </div>
            </div>

            {/* Pairing cards */}
            <div className="space-y-3 border-t border-border pt-6">
              <p className="font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
                Styled With This Drop
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {NEW_ARRIVAL_PAIRINGS.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    className="group flex items-center gap-4 border border-border rounded-lg p-3 bg-background hover:border-accent transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                      <Image
                        src={item.imageSrc}
                        alt={item.imageAlt}
                        fill
                        sizes="80px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-accent">
                        {item.categoryLabel}
                      </p>
                      <h4 className="font-serif text-lg text-foreground truncate group-hover:text-accent transition-colors">
                        {item.title}
                      </h4>
                      <p className="font-sans line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                        {item.note}
                      </p>
                      <p className="font-sans text-xs font-medium text-foreground">
                        {formatPrice(item.price)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
        </Reveal>
      </Container>
    </section>
  );
}
