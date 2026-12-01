"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon, ShoppingBagIcon } from "@/components/ui/icons";
import { useCart } from "@/lib/cartContext";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/store";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  className?: string;
}

/**
 * ProductCard matching @components/ProductCard.jsx:
 * 1:1 studio image, top-left pill badge, top-right wishlist toggle with heart-pop,
 * category + finish swatches, PT Serif title, GH₵ price, and pill CTA.
 */
export function ProductCard({
  product,
  priority = false,
  className,
}: ProductCardProps) {
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const { addItem } = useCart();
  const categoryLabel = product.category === "handbags" ? "Handbags" : "Shoes";
  const isSoldOut = product.stockQuantity === 0;
  const gallery =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [{ url: product.imageSrc, alt: product.imageAlt }];
  const activeImage = gallery[activeImgIdx] ?? gallery[0];

  useEffect(() => {
    if (gallery.length <= 1) return;
    const timer = setInterval(() => {
      setActiveImgIdx((prev) => (prev + 1) % gallery.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [gallery.length]);

  const handleQuickAdd = () => {
    if (isSoldOut) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        imageUrl: product.imageSrc,
        selectedColor: product.colorOptions[0],
        selectedSize: product.category === "shoes" ? product.sizes?.[0] || "EU 39" : undefined,
        maxStock: product.stockQuantity,
      },
      1,
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <article
      className={cn(
        "group flex flex-col gap-0 bg-card rounded-lg overflow-hidden border border-border transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_14px_34px_-16px_rgba(36,33,31,0.18)]",
        className,
      )}
    >
      {/* Image + Overlays */}
      <div className="relative aspect-square w-full overflow-hidden bg-muted">
        <Link
          href={`/products/${product.slug}`}
          className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Image
            src={activeImage.url}
            alt={activeImage.alt}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          />
        </Link>

        {gallery.length > 1 ? (
          <div className="pointer-events-none absolute bottom-2 inset-x-0 flex justify-center gap-1">
            {gallery.map((_, idx) => (
              <span
                key={idx}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  idx === activeImgIdx ? "w-4 bg-white" : "w-1.5 bg-white/60",
                )}
              />
            ))}
          </div>
        ) : null}

        {product.badge ? (
          <span className="pointer-events-none absolute top-2.5 left-2.5 bg-background/95 backdrop-blur-xs font-sans text-[9px] font-medium tracking-[0.12em] uppercase px-2.5 py-0.5 rounded-full text-foreground">
            {product.badge}
          </span>
        ) : null}

        <button
          type="button"
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={isWishlisted}
          onClick={() => setIsWishlisted((prev) => !prev)}
          className={cn(
            "absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            isWishlisted
              ? "bg-primary text-accent animate-heart-pop"
              : "bg-background/95 text-foreground hover:bg-primary hover:text-primary-foreground",
          )}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            aria-hidden="true"
          >
            <path
              fill={isWishlisted ? "currentColor" : "none"}
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.4}
              d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"
            />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-sans text-[10px] tracking-[0.16em] uppercase text-accent">
            {categoryLabel}
          </span>

          <div
            className="flex items-center gap-1"
            aria-label={`${product.colorOptions.length} finish options`}
          >
            {product.colorOptions.map((hex) => (
              <span
                key={hex}
                aria-hidden="true"
                className="h-2 w-2 rounded-full border border-border"
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <Link
          href={`/products/${product.slug}`}
          className="font-serif text-[15px] leading-snug text-card-foreground hover:text-accent transition-colors line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-sans text-[13px] font-medium text-foreground">
            {formatPrice(product.price)}
          </span>
          {product.compareAtPrice ? (
            <span className="font-sans text-[11px] text-muted-foreground line-through">
              {formatPrice(product.compareAtPrice)}
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-2 flex items-center gap-1.5">
          <button
            type="button"
            disabled={isSoldOut}
            onClick={handleQuickAdd}
            className="flex-1 flex items-center justify-center gap-1.5 bg-primary text-primary-foreground rounded-full py-1.5 px-3 font-sans text-[11px] font-medium transition-opacity hover:opacity-90 disabled:opacity-45"
          >
            <ShoppingBagIcon className="h-3 w-3" />
            <span>{isSoldOut ? "Sold out" : justAdded ? "Added ✓" : "Add to bag"}</span>
          </button>

          <Link
            href={`/products/${product.slug}`}
            aria-label={`View ${product.name}`}
            className="flex items-center justify-center border border-foreground/70 rounded-full p-1.5 text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
