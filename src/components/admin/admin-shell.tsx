"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CloseIcon, MenuIcon } from "@/components/ui/icons";
import type { AdminProfile } from "@/lib/adminAuth";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Dashboard", href: "/admin/dashboard" },
  { label: "Products", href: "/admin/products" },
  { label: "Orders", href: "/admin/orders" },
  { label: "Inventory", href: "/admin/inventory" },
  { label: "Settings", href: "/admin/settings" },
] as const;

export function AdminShell({
  admin,
  children,
}: {
  admin: AdminProfile;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/admin/auth/logout", { method: "POST" });
      if (isSupabaseConfigured()) {
        await supabase.auth.signOut().catch(() => {});
      }
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card">
        <div className="px-6 py-6 border-b border-border space-y-1">
          <Link
            href="/admin/dashboard"
            className="block font-serif text-lg tracking-[0.22em] uppercase text-foreground"
          >
            HerLuxBags
          </Link>
          <p className="font-sans text-[10px] tracking-[0.2em] uppercase text-accent">
            Admin Atelier
          </p>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 px-4 py-5 space-y-1.5">
          {ADMIN_NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3.5 py-2.5 font-sans text-xs font-medium tracking-[0.08em] uppercase transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border space-y-3">
          <div className="rounded-lg bg-muted/60 px-3 py-2.5 space-y-0.5">
            <p className="font-sans text-xs font-medium text-foreground truncate">{admin.name}</p>
            <p className="font-sans text-[11px] text-muted-foreground truncate">{admin.email}</p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <Link
              href="/"
              className="font-sans text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
            >
              Storefront
            </Link>
            <button
              type="button"
              disabled={signingOut}
              onClick={handleSignOut}
              className="rounded-full border border-border px-3.5 py-1.5 font-sans text-[11px] font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50"
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Topbar */}
      <header className="lg:hidden sticky top-0 z-40 bg-card/95 backdrop-blur border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Open admin menu"
            onClick={() => setMobileOpen(true)}
            className="p-1.5 text-foreground"
          >
            <MenuIcon className="h-5 w-5" />
          </button>
          <Link
            href="/admin/dashboard"
            className="font-serif text-base tracking-[0.2em] uppercase text-foreground"
          >
            HerLuxBags Admin
          </Link>
        </div>
        <button
          type="button"
          disabled={signingOut}
          onClick={handleSignOut}
          className="rounded-full border border-border px-3 py-1 font-sans text-[11px] font-medium text-foreground"
        >
          Sign out
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile admin navigation"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-espresso/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-card h-full border-r border-border flex flex-col">
            <div className="px-5 py-4 border-b border-border flex items-center justify-between">
              <span className="font-serif text-lg tracking-[0.2em] uppercase">HerLuxBags</span>
              <button
                type="button"
                aria-label="Close admin menu"
                onClick={() => setMobileOpen(false)}
                className="p-1"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 p-4 space-y-1.5">
              {ADMIN_NAV.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "block rounded-lg px-3.5 py-2.5 font-sans text-xs font-medium tracking-[0.08em] uppercase",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-border space-y-2">
              <p className="font-sans text-xs font-medium text-foreground">{admin.name}</p>
              <p className="font-sans text-[11px] text-muted-foreground">{admin.email}</p>
              <Link
                href="/"
                className="block pt-1 font-sans text-xs text-accent underline underline-offset-4"
              >
                View public storefront
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
