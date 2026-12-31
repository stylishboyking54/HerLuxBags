"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { CheckoutAuthModal } from "@/components/checkout/checkout-auth-modal";
import { NAV_LINKS, SITE_BRAND } from "@/data/homepage";
import { Container } from "@/components/ui/container";
import { ShoppingBagIcon } from "@/components/ui/icons";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useCart } from "@/lib/cartContext";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import { cn } from "@/lib/utils";

/**
 * HerLuxBags Navbar:
 * 3-column header (desktop links | centered wordmark | utility icons + sign in + bag) + mobile bottom bar.
 */
export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, hydrated } = useCart();
  const [customerUser, setCustomerUser] = useState<User | null>(null);
  const [isAdminUser, setIsAdminUser] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const syncedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let mounted = true;

    const syncSession = async (user: User | null, accessToken?: string) => {
      if (!mounted) return;
      setCustomerUser(user);
      if (!user || !accessToken) {
        setIsAdminUser(false);
        syncedTokenRef.current = null;
        return;
      }
      if (syncedTokenRef.current === accessToken) return;
      syncedTokenRef.current = accessToken;
      try {
        const res = await fetch("/api/admin/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessToken }),
        });
        if (mounted && res.ok) {
          const json = await res.json();
          setIsAdminUser(Boolean(json.isAdmin));
        }
      } catch {
        // ignore
      }
    };

    try {
      supabase.auth
        .getSession()
        .then(({ data }) => {
          syncSession(data.session?.user ?? null, data.session?.access_token);
        })
        .catch(() => {});
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        syncSession(session?.user ?? null, session?.access_token);
      });
      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    } catch {
      return () => {
        mounted = false;
      };
    }
  }, []);

  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/shop") return pathname === "/shop";
    if (href === "/about") return pathname === "/about";
    if (href === "/contact") return pathname === "/contact";
    return false;
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full">
      {/* Main navbar */}
      <div className="bg-background/95 backdrop-blur border-b border-border">
        <Container>
          <div className="flex items-center justify-between py-3 lg:py-3.5 gap-6">
            {/* Left — desktop nav links */}
            <div className="flex items-center flex-1 space-x-6">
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

            {/* Right — utility icons + sign in + bag link */}
            <div className="flex items-center justify-end gap-2.5 sm:gap-3.5 flex-1">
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

              {customerUser ? (() => {
                const meta = (customerUser.user_metadata ?? {}) as Record<string, unknown>;
                const displayName = String(meta.full_name ?? meta.name ?? customerUser.email ?? "Client");
                const firstName = displayName.split(/\s+/)[0] || "Account";
                const avatarUrl = typeof meta.avatar_url === "string"
                  ? meta.avatar_url
                  : typeof meta.picture === "string"
                    ? meta.picture
                    : undefined;
                return (
                  <div className="flex items-center gap-2">
                    {isAdminUser ? (
                      <Link
                        href="/admin/dashboard"
                        className="rounded-full bg-accent text-accent-foreground px-3 py-1.5 font-sans text-[11px] font-medium uppercase tracking-wider hover:opacity-90 transition-opacity"
                      >
                        Admin
                      </Link>
                    ) : null}
                    <Link
                      href="/profile"
                      aria-label="Your profile and picture"
                      className="flex items-center gap-2 border border-border bg-card rounded-full pl-1 pr-2.5 sm:pr-3.5 py-1 font-sans text-xs font-medium text-foreground hover:border-accent transition-colors"
                    >
                      <UserAvatar avatarUrl={avatarUrl} name={displayName} size="sm" />
                      <span className="hidden sm:inline max-w-[90px] truncate">{firstName}</span>
                    </Link>
                  </div>
                );
              })() : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="flex items-center gap-1.5 border border-foreground/25 rounded-full px-3 sm:px-3.5 py-2 font-sans text-xs font-medium text-foreground hover:bg-muted transition-colors whitespace-nowrap"
                >
                  <span>Sign in</span>
                </button>
              )}

              <Link
                href="/cart"
                aria-label={`View shopping bag${hydrated && itemCount > 0 ? ` (${itemCount} items)` : ""}`}
                className="flex items-center gap-1.5 bg-primary text-primary-foreground rounded-full px-3.5 sm:px-4 py-2 hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-card/95 backdrop-blur px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1">
          <Link
            href="/"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 font-sans text-[10px] font-medium transition-colors",
              pathname === "/"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20h14V9.5" />
            </svg>
            <span>Home</span>
          </Link>

          <Link
            href="/shop"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 font-sans text-[10px] font-medium transition-colors",
              pathname === "/shop"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
            <span>Shop</span>
          </Link>

          <Link
            href="/cart"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 font-sans text-[10px] font-medium transition-colors",
              pathname === "/cart"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <ShoppingBagIcon className="h-4 w-4" />
            <span>Bag{hydrated && itemCount > 0 ? ` (${itemCount})` : ""}</span>
          </Link>

          <Link
            href="/contact"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 font-sans text-[10px] font-medium transition-colors",
              pathname === "/contact"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>Contact</span>
          </Link>

          <Link
            href="/profile"
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 font-sans text-[10px] font-medium transition-colors",
              pathname === "/profile"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 20c0-3.5 3.6-6 8-6s8 2.5 8 6" />
            </svg>
            <span>Profile</span>
          </Link>
        </div>
      </nav>
      </header>

      <CheckoutAuthModal
        open={authModalOpen}
        showGuestOption={false}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={async (_prefill, isAdmin) => {
          const { data } = await supabase.auth.getUser();
          setCustomerUser(data.user ?? null);
          setAuthModalOpen(false);
          if (isAdmin) {
            setIsAdminUser(true);
            router.push("/admin/dashboard");
          }
        }}
      />
    </>
  );
}
