"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let cancelled = false;
    try {
      supabase.auth
        .getSession()
        .then(async ({ data }) => {
          const token = data.session?.access_token;
          if (!token || cancelled) return;
          const res = await fetch("/api/admin/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ accessToken: token }),
          });
          if (!cancelled && res.ok) {
            const json = await res.json();
            if (json.isAdmin) {
              const params = new URLSearchParams(window.location.search);
              const nextPath = params.get("redirect");
              const safeRedirect =
                nextPath && nextPath.startsWith("/admin") && nextPath !== "/admin/login"
                  ? nextPath
                  : "/admin/dashboard";
              router.replace(safeRedirect);
              router.refresh();
            }
          }
        })
        .catch(() => {});
    } catch {
      // ignore
    }
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed. Verify your administrator credentials.");
        setLoading(false);
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const nextPath = params.get("redirect");
      const safeRedirect =
        nextPath && nextPath.startsWith("/admin") && nextPath !== "/admin/login"
          ? nextPath
          : "/admin/dashboard";

      router.push(safeRedirect);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link
            href="/"
            className="inline-block font-serif text-2xl tracking-[0.26em] uppercase text-foreground"
          >
            HerLuxBags
          </Link>
          <p className="font-sans text-xs tracking-[0.2em] uppercase text-accent">
            Private Administration Portal
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-card border border-border rounded-xl p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="space-y-1">
            <h1 className="font-serif text-2xl text-foreground">Administrator Sign In</h1>
            <p className="font-sans text-xs text-muted-foreground">
              Restricted to authorized HerLuxBags staff accounts.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-sans text-xs text-red-700"
            >
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="block font-sans text-xs font-medium uppercase tracking-[0.14em] text-foreground">
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@herluxbags.com"
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="block font-sans text-xs font-medium uppercase tracking-[0.14em] text-foreground">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-primary text-primary-foreground py-3 px-6 font-sans text-xs font-medium tracking-[0.16em] uppercase hover:opacity-90 transition-opacity disabled:opacity-60"
          >
            {loading ? "Verifying Access…" : "Sign In to Dashboard"}
          </button>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="font-sans text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            &larr; Return to HerLuxBags storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
