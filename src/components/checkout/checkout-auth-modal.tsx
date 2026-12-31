"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { GHANA_REGIONS } from "@/lib/delivery";

export interface CustomerProfilePrefill {
  fullName: string;
  whatsapp: string;
  address: string;
  city: string;
  region: string;
}

interface CheckoutAuthModalProps {
  open: boolean;
  onClose: () => void;
  onGuestContinue?: () => void;
  onAuthenticated: (prefill: CustomerProfilePrefill, isAdmin?: boolean) => void;
  showGuestOption?: boolean;
  redirectPath?: string;
}

export function CheckoutAuthModal({
  open,
  onClose,
  onGuestContinue,
  onAuthenticated,
  showGuestOption = true,
  redirectPath,
}: CheckoutAuthModalProps) {
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState<string>("Greater Accra");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError || !data.user) {
        setError(signInError?.message || "Invalid email or password.");
        setLoading(false);
        return;
      }
      let isAdmin = false;
      if (data.session?.access_token) {
        try {
          const adminRes = await fetch("/api/admin/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accessToken: data.session.access_token }),
          });
          if (adminRes.ok) {
            const adminJson = await adminRes.json();
            isAdmin = Boolean(adminJson.isAdmin);
          }
        } catch {
          // ignore
        }
      }
      const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
      onAuthenticated(
        {
          fullName: String(meta.full_name ?? meta.name ?? ""),
          whatsapp: String(meta.whatsapp ?? data.user.phone ?? ""),
          address: String(meta.address ?? ""),
          city: String(meta.city ?? ""),
          region: String(meta.region ?? "Greater Accra"),
        },
        isAdmin,
      );
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            whatsapp: whatsapp.trim(),
            address: address.trim(),
            city: city.trim(),
            region,
          },
        },
      });
      if (signUpError || !data.user) {
        setError(signUpError?.message || "Could not create account.");
        setLoading(false);
        return;
      }
      onAuthenticated({
        fullName: fullName.trim(),
        whatsapp: whatsapp.trim(),
        address: address.trim(),
        city: city.trim(),
        region,
      });
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const targetPath =
        redirectPath ??
        (typeof window !== "undefined" ? window.location.pathname : "/checkout");
      const redirectTo =
        typeof window !== "undefined" ? `${window.location.origin}${targetPath}` : undefined;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (oauthError) {
        setError(oauthError.message);
        setLoading(false);
      }
    } catch {
      setError("Unable to start Google sign in.");
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-auth-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-accent">
              {showGuestOption ? "Express Checkout" : "HerLuxBags Account"}
            </p>
            <h2 id="checkout-auth-title" className="font-serif text-2xl text-foreground">
              {showGuestOption ? "Sign in or Continue as Guest" : "Sign In or Create Account"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-3 py-1 font-sans text-xs hover:bg-muted"
          >
            Close
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="w-full flex items-center justify-center gap-2.5 rounded-lg border border-border bg-background py-2.5 px-4 font-sans text-xs font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.2 0 6-1.1 8-3l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.3 7.3 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.3 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V6.7H1.3C.5 8.3 0 10.1 0 12s.5 3.7 1.3 5.3l4-3.1Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.7l4 3.1c.9-2.9 3.6-5 6.7-5Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="relative flex items-center py-0.5">
          <div className="flex-1 border-t border-border" />
          <span className="px-3 font-sans text-[10px] uppercase tracking-widest text-muted-foreground">
            or with email
          </span>
          <div className="flex-1 border-t border-border" />
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1 font-sans text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setTab("signin");
              setError(null);
            }}
            className={`rounded-md py-2 transition-colors ${
              tab === "signin" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("signup");
              setError(null);
            }}
            className={`rounded-md py-2 transition-colors ${
              tab === "signup" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground"
            }`}
          >
            Create Account
          </button>
        </div>

        {error ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-sans text-xs text-red-700">
            {error}
          </div>
        ) : null}

        {tab === "signin" ? (
          <form onSubmit={handleSignIn} className="space-y-3.5">
            <div className="space-y-1">
              <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ama@example.com"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                Password *
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-primary text-primary-foreground py-3 font-sans text-xs font-medium uppercase tracking-[0.14em] hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Signing In…" : "Sign In & Auto-Fill Details"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignUp} className="space-y-3">
            <div className="space-y-1">
              <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ama Mensah"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                WhatsApp Number *
              </label>
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="+233 24 000 0000"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Accra"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-sans text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                  Region
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 font-sans text-sm"
                >
                  {GHANA_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                Delivery Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="14 Lagos Ave, East Legon"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ama@example.com"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="block font-sans text-xs font-medium uppercase tracking-wider">
                Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-primary text-primary-foreground py-3 font-sans text-xs font-medium uppercase tracking-[0.14em] hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Creating Account…" : "Create Account & Continue"}
            </button>
          </form>
        )}

        {showGuestOption && onGuestContinue ? (
          <div className="relative pt-1">
            <div className="border-t border-border" />
            <button
              type="button"
              onClick={onGuestContinue}
              className="mt-4 w-full rounded-full border border-border bg-background py-2.5 font-sans text-xs font-medium uppercase tracking-[0.14em] text-foreground hover:bg-muted transition-colors"
            >
              Continue as Guest (Fill Manually)
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
