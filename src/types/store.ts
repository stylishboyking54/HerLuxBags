/**
 * Core domain types for the HerLuxBags storefront UI.
 * Shaped to transition cleanly to Supabase PostgreSQL records in later stages.
 */

export type ProductCategory = "handbags" | "shoes";

export interface ProductImageItem {
  url: string;
  alt: string;
}

export interface Product {
  id: string;
  slug: string;
  sku?: string;
  name: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  price: number;
  compareAtPrice?: number;
  imageSrc: string;
  imageAlt: string;
  gallery?: ProductImageItem[];
  badge?: "Best seller" | "Low stock" | "New" | "Limited" | "Signature";
  colorOptions: string[];
  sizes?: string[];
  stockQuantity?: number;
  featured?: boolean;
  isNewArrival?: boolean;
  material?: string;
  dimensions?: string;
  hardware?: string;
}

export interface CategoryItem {
  id: ProductCategory;
  title: string;
  eyebrow: string;
  description: string;
  itemCountLabel: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface SocialChannel {
  id: "whatsapp" | "tiktok" | "instagram";
  name: string;
  handle: string;
  eyebrow: string;
  description: string;
  ctaLabel: string;
  href: string;
}
