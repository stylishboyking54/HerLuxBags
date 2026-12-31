"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { CheckoutAuthModal } from "@/components/checkout/checkout-auth-modal";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

export function CustomerAccountCard() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let cancelled = false;
    try {
      supabase.auth
        .getUser()
        .then(({ data }) => {
          if (!cancelled) {
            setUser(data.user ?? null);
            setLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) setLoading(false);
        });
    } catch {
      queueMicrotask(() => {
        if (!cancelled) setLoading(false);
      });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 font-sans text-xs text-muted-foreground">
        Checking account status…
      </div>
    );
  }

  if (user) {
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const displayName = String(meta.full_name ?? meta.name ?? user.email ?? "Valued Client");
    return (
      <div className="rounded-xl border border-border bg-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-accent">
            Signed-In Client
          </p>
          <p className="font-serif text-xl text-foreground">{displayName}</p>
          {user.email ? (
            <p className="font-sans text-xs text-muted-foreground">{user.email}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="rounded-full border border-border px-5 py-2 font-sans text-xs font-medium text-foreground hover:bg-muted transition-colors self-start sm:self-auto"
        >
          Sign Out
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-border bg-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-accent">
            Client Sign In
          </p>
          <h2 className="font-serif text-xl text-foreground">
            Sign in with Google or Email
          </h2>
          <p className="font-sans text-xs text-muted-foreground">
            Save your details for faster concierge checkout.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="rounded-full bg-primary text-primary-foreground px-6 py-2.5 font-sans text-xs font-medium uppercase tracking-[0.14em] hover:opacity-90 transition-opacity self-start sm:self-auto"
        >
          Sign In / Create Account
        </button>
      </div>

      <CheckoutAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onGuestContinue={() => setAuthModalOpen(false)}
        onAuthenticated={async () => {
          const { data } = await supabase.auth.getUser();
          setUser(data.user ?? null);
          setAuthModalOpen(false);
        }}
      />
    </>
  );
}
