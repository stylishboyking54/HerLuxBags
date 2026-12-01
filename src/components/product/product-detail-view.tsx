"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components/ui/container";
import { ShoppingBagIcon, WhatsAppIcon } from "@/components/ui/icons";
import { ProductCard } from "@/components/ui/product-card";
import { Reveal } from "@/components/ui/reveal";
import { useCart } from "@/lib/cartContext";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/store";

const SHOE_SIZES = ["EU 37", "EU 38", "EU 39", "EU 40", "EU 41", "EU 42"] as const;

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
}

/**
 * Product Detail view matching the HerLuxBags — Product mockup.
 */
export function ProductDetailView({
  product,
  relatedProducts,
}: ProductDetailViewProps) {
  const { addItem } = useCart();
  const gallery =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [{ url: product.imageSrc, alt: product.imageAlt }];
  const availableSizes =
    product.sizes && product.sizes.length > 0
      ? product.sizes
      : [...SHOE_SIZES];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isGalleryPaused, setIsGalleryPaused] = useState(false);

  useEffect(() => {
    if (gallery.length <= 1 || isGalleryPaused) return;
    const timer = setInterval(() => {
      setActiveImageIdx((prev) => (prev + 1) % gallery.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [gallery.length, isGalleryPaused]);
  const [selectedColor, setSelectedColor] = useState(
    product.colorOptions[0] ?? "#24211F",
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    availableSizes.includes("EU 39") ? "EU 39" : (availableSizes[0] ?? "EU 39"),
  );
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [addedToBag, setAddedToBag] = useState(false);
  const [showInquiryPreview, setShowInquiryPreview] = useState(false);

  const categoryLabel = product.category === "handbags" ? "Handbags" : "Shoes";
  const isShoe = product.category === "shoes";
  const isSoldOut = product.stockQuantity === 0;
  const activeImage = gallery[activeImageIdx] ?? gallery[0];

  const handleAddToBag = () => {
    if (isSoldOut) return;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        price: product.price,
        imageUrl: activeImage.url,
        selectedColor,
        selectedSize: isShoe || (product.sizes && product.sizes.length > 0) ? selectedSize : undefined,
        maxStock: product.stockQuantity,
      },
      quantity,
    );
    setAddedToBag(true);
    setTimeout(() => setAddedToBag(false), 3000);
  };

  return (
    <section className="bg-background py-6 lg:py-10">
      <Container className="space-y-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-sans text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/shop?category=${product.category}`}
            className="hover:text-foreground transition-colors"
          >
            {categoryLabel}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground font-medium truncate">{product.name}</span>
        </nav>

        {/* Main 2-Column Product Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Gallery */}
          <div
            className="animate-fade-up lg:col-span-5 space-y-4"
            onMouseEnter={() => setIsGalleryPaused(true)}
            onMouseLeave={() => setIsGalleryPaused(false)}
          >
            <div className="relative aspect-[4/5] w-full max-w-md mx-auto lg:max-w-none overflow-hidden rounded-xl border border-border bg-muted">
              <Image
                src={activeImage.url}
                alt={activeImage.alt}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
              {product.badge ? (
                <span className="absolute top-3.5 left-3.5 bg-background/95 backdrop-blur-xs font-sans text-[10px] font-medium tracking-[0.14em] uppercase px-3 py-1 rounded-full text-foreground">
                  {product.badge}
                </span>
              ) : null}
            </div>
            {gallery.length > 1 ? (
              <div className="grid grid-cols-4 gap-2.5 max-w-md mx-auto lg:max-w-none">
                {gallery.map((img, idx) => (
                  <button
                    key={`${img.url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={cn(
                      "relative aspect-square rounded-lg overflow-hidden border transition-all",
                      activeImageIdx === idx
                        ? "border-foreground ring-2 ring-accent"
                        : "border-border opacity-75 hover:opacity-100",
                    )}
                  >
                    <Image src={img.url} alt={img.alt} fill sizes="100px" className="object-cover" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* Right: Details */}
          <div className="animate-fade-up-delayed lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-espresso px-3 py-1 font-sans text-[10px] font-medium tracking-[0.16em] uppercase text-primary-foreground">
                {isSoldOut ? "Sold out" : "In stock — Accra"}
              </span>
              <span className="font-sans text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                {(product.sku || product.id).toUpperCase()}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="font-serif text-2xl sm:text-3xl text-foreground leading-tight">
                {product.name}
              </h1>
              <p className="font-sans text-xs text-muted-foreground">
                4.9 ★ · Curated HerLuxBags Accra Edit
              </p>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="font-sans text-xl font-medium text-foreground">
                {formatPrice(product.price)}
              </span>
              {product.compareAtPrice ? (
                <span className="font-sans text-base text-muted-foreground line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
              ) : null}
            </div>

            <p className="font-sans text-sm sm:text-base leading-relaxed text-muted-foreground">
              {product.description}
            </p>

            {/* Color Swatches */}
            <div className="space-y-2 pt-1">
              <p className="font-sans text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                Finish Options
              </p>
              <div className="flex items-center gap-3">
                {product.colorOptions.map((hex) => {
                  const isSelected = selectedColor === hex;
                  return (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Select colour ${hex}`}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedColor(hex)}
                      className={cn(
                        "h-7 w-7 rounded-full border transition-transform",
                        isSelected
                          ? "scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-background border-foreground"
                          : "border-border hover:scale-105",
                      )}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Shoe Size Selector */}
            {isShoe || (product.sizes && product.sizes.length > 0) ? (
              <div className="space-y-2 pt-1">
                <p className="font-sans text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Select Size
                </p>
                <div className="flex flex-wrap gap-2">
                  {availableSizes.map((size) => {
                    const active = selectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedSize(size)}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 font-sans text-xs font-medium transition-colors",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "border border-border bg-card text-foreground hover:border-accent",
                        )}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* Quantity + CTAs */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex items-center border border-border bg-card rounded-full px-3 py-2">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 flex items-center justify-center text-foreground hover:text-accent"
                  >
                    &minus;
                  </button>
                  <span className="w-8 text-center font-sans text-sm font-medium text-foreground">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-7 h-7 flex items-center justify-center text-foreground hover:text-accent"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isSoldOut}
                  onClick={handleAddToBag}
                  className="flex-1 flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground py-3 px-6 font-sans text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <ShoppingBagIcon className="h-4 w-4" />
                  <span>{isSoldOut ? "Sold Out" : addedToBag ? "Added to Bag ✓" : "Add to Bag"}</span>
                </button>

                <button
                  type="button"
                  aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
                  aria-pressed={isWishlisted}
                  onClick={() => setIsWishlisted((prev) => !prev)}
                  className={cn(
                    "w-11 h-11 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                    isWishlisted
                      ? "border-primary bg-primary text-accent animate-heart-pop"
                      : "border-border bg-card text-foreground hover:border-accent",
                  )}
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                    <path
                      fill={isWishlisted ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.2}
                      d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"
                    />
                  </svg>
                </button>
              </div>

              {addedToBag ? (
                <div className="animate-drawer-in flex items-center justify-between rounded-lg border border-accent/40 bg-card px-4 py-3 font-sans text-xs">
                  <span className="text-foreground">Added {quantity} &times; {product.name} to your bag.</span>
                  <Link href="/cart" className="font-medium text-accent underline underline-offset-4">
                    View Bag &amp; Checkout &rarr;
                  </Link>
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setShowInquiryPreview((v) => !v)}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1FA855] text-white py-3 px-6 font-sans text-xs sm:text-sm font-medium hover:opacity-95 transition-opacity"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Inquire on WhatsApp</span>
              </button>

              {showInquiryPreview ? (
                <div className="animate-drawer-in rounded-lg border border-accent/40 bg-card p-4 font-sans text-xs space-y-1.5">
                  <p className="font-medium text-foreground">
                    WhatsApp Inquiry Preview (Stage 2+ will open WhatsApp directly):
                  </p>
                  <p className="text-muted-foreground leading-relaxed">
                    &ldquo;Hello HerLuxBags, I&apos;d like to inquire about{" "}
                    <span className="text-foreground font-medium">
                      {quantity} × {product.name}
                    </span>
                    {isShoe ? ` (${selectedSize})` : ""} ({formatPrice(product.price * quantity)}).&rdquo;
                  </p>
                </div>
              ) : null}
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-lg border border-border bg-card p-3 text-center">
                <p className="font-sans text-xs font-medium text-foreground">48h delivery</p>
                <p className="font-sans text-[11px] text-muted-foreground mt-0.5">Across Ghana</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-3 text-center">
                <p className="font-sans text-xs font-medium text-foreground">Digital receipt</p>
                <p className="font-sans text-[11px] text-muted-foreground mt-0.5">Every order</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-3 text-center">
                <p className="font-sans text-xs font-medium text-foreground">7-day exchange</p>
                <p className="font-sans text-[11px] text-muted-foreground mt-0.5">Unworn items</p>
              </div>
            </div>

            {/* Specs */}
            <dl className="divide-y divide-border border-y border-border font-sans text-xs sm:text-sm">
              {product.material ? (
                <div className="flex justify-between py-2.5">
                  <dt className="text-muted-foreground">Material</dt>
                  <dd className="font-medium text-foreground">{product.material}</dd>
                </div>
              ) : null}
              {product.dimensions ? (
                <div className="flex justify-between py-2.5">
                  <dt className="text-muted-foreground">Dimensions</dt>
                  <dd className="font-medium text-foreground">{product.dimensions}</dd>
                </div>
              ) : null}
              {product.hardware ? (
                <div className="flex justify-between py-2.5">
                  <dt className="text-muted-foreground">Hardware</dt>
                  <dd className="font-medium text-foreground">{product.hardware}</dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>

        {/* Complete the look */}
        <Reveal>
          <div className="space-y-5 pt-4">
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-serif text-2xl lg:text-3xl text-foreground">
                Complete the look
              </h2>
              <Link
                href="/shop"
                className="font-sans text-sm font-medium text-foreground underline underline-offset-8 decoration-accent decoration-2"
              >
                View all
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 lg:gap-4">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
