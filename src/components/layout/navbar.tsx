"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_LINKS, SITE_BRAND } from "@/data/homepage";
import { Container } from "@/components/ui/container";
import { CloseIcon, MenuIcon, ShoppingBagIcon } from "@/components/ui/icons";
import { useCart } from "@/lib/cartContext";
import { cn } from "@/lib/utils";

/**
 * HerLuxBags Navbar matching @components/Navbar.jsx:
 * Announcement bar + 3-column header (links | centered wordmark | utility icons + bag).
 */
export function Navbar() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { itemCount, hydrated } = useCart();

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [isMobileMenuOpen]);

  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/shop") return pathname === "/shop";
    if (href === "/about") return pathname === "/about";
    if (href === "/contact") return pathname === "/contact";
    return false;
  };

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Main navbar */}
      <div className="bg-background/95 backdrop-blur border-b border-border">
        <Container>
          <div className="flex items-center justify-between py-3 lg:py-3.5 gap-6">
            {/* Left — mobile hamburger OR desktop nav links */}
            <div className="flex items-center flex-1 space-x-6">
              
              <button
                type="button"
                aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={isMobileMenuOpen}
                onClick={() => setIsMobileMenuOpen((v) => !v)}
                className="lg:hidden flex items-center justify-center text-foreground p-1"
              >
                {isMobileMenuOpen ? (
                  <CloseIcon className="h-5 w-5" />
                ) : (
                  <MenuIcon className="h-5 w-5" />
                )}
              </button>

              <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 xl:gap-7">
                {NAV_LINKS.map((item) => {
                  const active = isNavActive(item.href);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={cn(
                        "font-sans text-xs font-medium tracking-[0.12em] uppercase transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
                        active
                          ? "text-foreground underline underline-offset-8 decoration-accent decoration-2"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Centre — Wordmark */}
            <div className="flex flex-col items-center shrink-0">
              <Link
                href="/"
                aria-label="HerLuxBags home"
                className="font-serif text-lg lg:text-[22px] tracking-[0.26em] uppercase text-foreground leading-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
              >
                {SITE_BRAND.name}
              </Link>
            </div>

            {/* Right — utility icons + bag link */}
            <div className="flex items-center justify-end gap-3.5 flex-1">
              <Link
                href="/shop"
                aria-label="Search collection"
                className="hidden md:flex items-center text-foreground hover:text-accent transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
                  <path d="m21 21-4.34-4.34" />
                  <circle cx="11" cy="11" r="8" />
                </svg>
              </Link>

              <Link
                href="/shop"
                aria-label="Saved pieces"
                className="hidden md:flex items-center text-foreground hover:text-accent transition-colors"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]" aria-hidden="true">
                  <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
                </svg>
              </Link>

              <Link
                href="/cart"
                aria-label={`View shopping bag${hydrated && itemCount > 0 ? ` (${itemCount} items)` : ""}`}
                className="flex items-center gap-1.5 bg-primary text-primary-foreground rounded-full px-4 py-2 hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <ShoppingBagIcon className="h-4 w-4" />
                <span className="font-sans text-xs font-medium">
                  Bag{hydrated && itemCount > 0 ? ` (${itemCount})` : ""}
                </span>
              </Link>
            </div>
          </div>
        </Container>
      </div>

      {/* Mobile nav drawer */}
      {isMobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="animate-drawer-in fixed inset-0 z-50 bg-background lg:hidden flex flex-col"
        >
          <div className="flex items-center justify-between px-5 sm:px-8 py-4 border-b border-border">
            <span className="font-serif text-xl tracking-[0.24em] uppercase text-foreground">
              {SITE_BRAND.name}
            </span>
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 text-foreground"
            >
              <CloseIcon className="h-6 w-6" />
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-6 py-4 border-b border-border">
            <ul className="divide-y divide-border">
              {NAV_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex min-h-[52px] items-center justify-between font-serif text-2xl text-foreground hover:text-accent transition-colors"
                  >
                    <span>{item.label}</span>
                    <span className="font-sans text-xs tracking-[0.2em] text-accent uppercase">
                      Explore
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="p-6 space-y-3">
            <Link
              href="/cart"
              onClick={() => setIsMobileMenuOpen(false)}
              className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground rounded-full py-3.5 font-sans text-sm font-medium"
            >
              <ShoppingBagIcon className="h-4 w-4" />
              View Bag{hydrated && itemCount > 0 ? ` (${itemCount})` : ""}
            </Link>
            <p className="text-center font-sans text-xs tracking-wide text-muted-foreground">
              {SITE_BRAND.name} — {SITE_BRAND.tagline}
            </p>
          </div>
        </div>
      )}
      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_LINKS.map((item) => {
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center rounded-lg py-1.5 font-sans text-[11px] font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}
          <Link
            href="/cart"
            className={cn(
              "flex flex-col items-center justify-center rounded-lg py-1.5 font-sans text-[11px] font-medium transition-colors",
              pathname === "/cart"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span>Bag{hydrated && itemCount > 0 ? ` (${itemCount})` : ""}</span>
          </Link>
        </div>
      </nav>
    </header>
  );
}
