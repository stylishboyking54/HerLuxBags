"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { CheckoutAuthModal } from "@/components/checkout/checkout-auth-modal";
import { UserAvatar } from "@/components/ui/user-avatar";
import { AVATAR_PRESETS, getInitials } from "@/lib/avatarPresets";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

function resizeImageToDataUrl(file: File, maxSize = 192): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/webp", 0.82));
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function CustomerAccountCard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(() => isSupabaseConfigured());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarMsg, setAvatarMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let cancelled = false;
    try {
      supabase.auth
        .getSession()
        .then(async ({ data }) => {
          if (cancelled) return;
          const session = data.session;
          setUser(session?.user ?? null);
          if (session?.access_token) {
            try {
              const res = await fetch("/api/admin/auth/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ accessToken: session.access_token }),
              });
              if (!cancelled && res.ok) {
                const json = await res.json();
                setIsAdmin(Boolean(json.isAdmin));
              }
            } catch {
              // ignore
            }
          }
          if (!cancelled) setLoading(false);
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

  const saveAvatarChoice = async (nextAvatarUrl: string) => {
    if (!user) return;
    setSavingAvatar(true);
    setAvatarMsg(null);
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: { avatar_url: nextAvatarUrl },
      });
      if (error) {
        setAvatarMsg(error.message);
      } else if (data.user) {
        setUser(data.user);
        setAvatarMsg("Profile picture updated.");
        setPickerOpen(false);
      }
    } catch {
      setAvatarMsg("Could not update profile picture.");
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleUploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setSavingAvatar(true);
    setAvatarMsg(null);
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      await saveAvatarChoice(dataUrl);
    } catch {
      setAvatarMsg("Could not process image. Please try a JPG or PNG photo.");
      setSavingAvatar(false);
    }
  };

  const handleSignOut = async () => {
    await Promise.all([
      supabase.auth.signOut().catch(() => {}),
      fetch("/api/admin/auth/logout", { method: "POST" }).catch(() => {}),
    ]);
    setUser(null);
    setIsAdmin(false);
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
    const avatarUrl = typeof meta.avatar_url === "string"
      ? meta.avatar_url
      : typeof meta.picture === "string"
        ? meta.picture
        : undefined;
    const initials = getInitials(displayName);

    return (
      <div className="rounded-xl border border-border bg-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <UserAvatar avatarUrl={avatarUrl} name={displayName} size="lg" />
            <div className="space-y-0.5">
              <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-accent">
                Signed-In Client
              </p>
              <p className="font-serif text-xl text-foreground">{displayName}</p>
              {user.email ? (
                <p className="font-sans text-xs text-muted-foreground">{user.email}</p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            {isAdmin ? (
              <Link
                href="/admin/dashboard"
                className="rounded-full bg-accent text-accent-foreground px-4 py-2 font-sans text-xs font-medium hover:opacity-90 transition-opacity"
              >
                Open Admin Dashboard
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setPickerOpen((v) => !v);
                setAvatarMsg(null);
              }}
              className="rounded-full bg-primary text-primary-foreground px-4 py-2 font-sans text-xs font-medium hover:opacity-90 transition-opacity"
            >
              {pickerOpen ? "Close Styles" : "Change Picture"}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-full border border-border px-4 py-2 font-sans text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>

        {avatarMsg ? (
          <p className="font-sans text-xs text-accent">{avatarMsg}</p>
        ) : null}

        {pickerOpen ? (
          <div className="border-t border-border pt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Choose a Luxury Avatar or Upload Your Photo
              </p>
              <label className="cursor-pointer rounded-full border border-border bg-background px-4 py-1.5 font-sans text-xs font-medium text-foreground hover:border-accent transition-colors">
                {savingAvatar ? "Saving…" : "Upload Photo"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={savingAvatar}
                  onChange={(e) => handleUploadPhoto(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {AVATAR_PRESETS.map((preset) => {
                const selected = avatarUrl === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={savingAvatar}
                    onClick={() => saveAvatarChoice(preset.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 transition-all ${
                      selected
                        ? "border-foreground bg-muted/50 ring-1 ring-accent"
                        : "border-border bg-background hover:border-accent"
                    }`}
                  >
                    <span
                      className="inline-flex h-11 w-11 items-center justify-center rounded-full border font-serif text-sm font-medium"
                      style={{
                        backgroundColor: preset.bg,
                        color: preset.fg,
                        borderColor: preset.ring,
                      }}
                    >
                      {initials}
                    </span>
                    <span className="font-sans text-[10px] text-center text-muted-foreground leading-tight">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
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
        showGuestOption={false}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={async (_prefill, adminFlag) => {
          const { data } = await supabase.auth.getUser();
          setUser(data.user ?? null);
          setAuthModalOpen(false);
          if (adminFlag) {
            setIsAdmin(true);
            router.push("/admin/dashboard");
          }
        }}
      />
    </>
  );
}
