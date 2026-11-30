"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DEMO_PRODUCTS } from "@/data/homepage";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/icons";
import { ProductCard } from "@/components/ui/product-card";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/store";

export type ShopFilterKey = "all" | "handbags" | "shoes" | "new" | "under-1600";
type SortKey = "newest" | "price-asc" | "price-desc";

const FILTER_PILLS: ReadonlyArray<{ key: ShopFilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "handbags", label: "Handbags" },
  { key: "shoes", label: "Shoes" },
  { key: "new", label: "New in" },
  { key: "under-1600", label: "Under GH₵1,600" },
];

interface ShopCatalogProps {
  initialFilter?: ShopFilterKey;
  products?: Product[];
}

/**
 * Interactive Shop catalog backed by Supabase published products (with demo fallback).
 */
export function ShopCatalog({
  initialFilter = "all",
  products = DEMO_PRODUCTS,
}: ShopCatalogProps) {
  const [activeFilter, setActiveFilter] = useState<ShopFilterKey>(initialFilter);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = products.filter((product) => {
      if (activeFilter === "handbags" && product.category !== "handbags") return false;
      if (activeFilter === "shoes" && product.category !== "shoes") return false;
      if (activeFilter === "new" && !product.isNewArrival && product.badge !== "New") {
        return false;
      }
      if (activeFilter === "under-1600" && product.price >= 1600) return false;

      if (query) {
        const matchesName = product.name.toLowerCase().includes(query);
        const matchesSub = product.subtitle.toLowerCase().includes(query);
        const matchesCategory = product.category.toLowerCase().includes(query);
        if (!matchesName && !matchesSub && !matchesCategory) return false;
      }

      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [activeFilter, searchQuery, sortBy, products]);

  const progressPercent = products.length > 0
    ? Math.round((filteredProducts.length / products.length) * 100)
    : 0;

  return (
    <section className="bg-background py-8 lg:py-10">
      <Container>
        {/* Header + Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="flex flex-col gap-2">
            <span className="font-sans text-[11px] tracking-[0.28em] uppercase text-accent">
              The collection — {products.length} curated pieces
            </span>
            <h1 className="font-serif text-3xl lg:text-4xl text-foreground">
              Shop all
            </h1>
            <p className="font-sans text-sm text-muted-foreground max-w-[440px]">
              Every piece is in-hand in Accra, shot in natural light and ready for
              WhatsApp inquiry with digital receipt.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2 border border-border bg-card rounded-full px-4 py-2 focus-within:border-accent">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4 text-muted-foreground shrink-0"
                aria-hidden="true"
              >
                <path d="m21 21-4.34-4.34" />
                <circle cx="11" cy="11" r="8" />
              </svg>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bags, heels…"
                aria-label="Search bags and heels"
                className="w-40 sm:w-48 bg-transparent font-sans text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 bg-primary text-primary-foreground rounded-full px-4 py-2 font-sans text-xs sm:text-sm font-medium">
              <span className="sr-only">Sort products</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                aria-label="Sort products"
                className="bg-transparent font-sans text-xs sm:text-sm font-medium focus:outline-none cursor-pointer"
              >
                <option value="newest" className="text-foreground bg-card">
                  Sort: Newest
                </option>
                <option value="price-asc" className="text-foreground bg-card">
                  Price: Low to High
                </option>
                <option value="price-desc" className="text-foreground bg-card">
                  Price: High to Low
                </option>
              </select>
            </label>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mt-6">
          {FILTER_PILLS.map((pill) => {
            const isSelected = activeFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setActiveFilter(pill.key)}
                className={cn(
                  "rounded-full px-4 py-2 font-sans text-xs sm:text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border border-border text-foreground hover:border-accent",
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 lg:gap-4 mt-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-12 rounded-xl border border-border bg-card p-10 text-center space-y-3">
            <p className="font-serif text-2xl text-foreground">
              No pieces match your current filter
            </p>
            <p className="font-sans text-sm text-muted-foreground">
              Try clearing your search or selecting &ldquo;All&rdquo; to view the full edit.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveFilter("all");
                setSearchQuery("");
              }}
              className="mt-2 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-6 py-2.5 font-sans text-sm font-medium"
            >
              Reset filters
            </button>
          </div>
        )}

        {/* Bottom Progress & WhatsApp Sizing Concierge */}
        <div className="flex flex-col items-center gap-3 mt-12">
          <p className="font-sans text-sm text-muted-foreground">
            Showing {filteredProducts.length} of {products.length} pieces
          </p>
          <div className="w-full max-w-[320px] h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <Link
            href="/#social"
            className="flex items-center gap-2 font-sans text-sm text-muted-foreground hover:text-foreground transition-colors mt-1"
          >
            <WhatsAppIcon className="h-4 w-4 text-accent" />
            <span>Can&apos;t find your size? WhatsApp us — we source on request.</span>
          </Link>
        </div>
      </Container>
    </section>
  );
}
