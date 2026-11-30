import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { CartProvider } from "@/lib/cartContext";
import "./globals.css";

/** PT Serif — editorial headings (matches reference design) */
const ptSerif = localFont({
  src: [
    {
      path: "./fonts/pt-serif-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/pt-serif-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/pt-serif-latin-700-normal.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-serif-var",
  display: "swap",
});

/** Plus Jakarta Sans — clean body / UI text (closest available to Inter) */
const jakartaSans = localFont({
  src: [
    {
      path: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2",
      weight: "200 800",
      style: "normal",
    },
  ],
  variable: "--font-sans-var",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HerLuxBags — Luxury Handbags & Sculpted Footwear",
  description:
    "Discover HerLuxBags: curated luxury handbags and sculpted footwear for the modern woman. Browse our signature collection, new arrivals, and order via WhatsApp. Accra-based, nationwide delivery across Ghana.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${ptSerif.variable} ${jakartaSans.variable}`}>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:text-xs focus:font-medium focus:tracking-widest focus:text-primary-foreground focus:uppercase focus:outline-2 focus:outline-gold-soft"
        >
          Skip to main content
        </a>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
