"use client";

import { useState } from "react";

interface SettingsInitial {
  site_name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  currency: string;
  whatsappNumber: string;
  boutiqueHours: string;
  standardDeliveryFee: number;
  expressDeliveryFee: number;
  freeDeliveryThreshold: number;
  lowStockThreshold: number;
}

export function SettingsForm({ initial }: { initial: SettingsInitial }) {
  const [form, setForm] = useState<SettingsInitial>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to save settings.");
      } else {
        setSaved(true);
      }
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-xs text-red-700">
          {error}
        </div>
      ) : null}
      {saved ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 font-sans text-xs text-emerald-800">
          Business settings updated.
        </div>
      ) : null}

      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <h2 className="font-serif text-xl text-foreground">Boutique Identity &amp; Contact</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Brand Name *
            </label>
            <input
              required
              value={form.site_name}
              onChange={(e) => setForm((p) => ({ ...p, site_name: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Tagline
            </label>
            <input
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Boutique Address
            </label>
            <input
              value={form.address}
              onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Boutique Hours
            </label>
            <input
              value={form.boutiqueHours}
              onChange={(e) => setForm((p) => ({ ...p, boutiqueHours: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Contact Phone
            </label>
            <input
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              WhatsApp Order Number (digits with country code)
            </label>
            <input
              value={form.whatsappNumber}
              onChange={(e) => setForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
              placeholder="233501234567"
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Concierge Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Currency Code
            </label>
            <input
              value={form.currency}
              onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm uppercase"
            />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <h2 className="font-serif text-xl text-foreground">Delivery &amp; Inventory Thresholds</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Accra Dispatch Fee (GH₵)
            </label>
            <input
              type="number"
              min="0"
              value={form.standardDeliveryFee}
              onChange={(e) =>
                setForm((p) => ({ ...p, standardDeliveryFee: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Nationwide Express Fee (GH₵)
            </label>
            <input
              type="number"
              min="0"
              value={form.expressDeliveryFee}
              onChange={(e) =>
                setForm((p) => ({ ...p, expressDeliveryFee: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Free Delivery Threshold (GH₵)
            </label>
            <input
              type="number"
              min="0"
              value={form.freeDeliveryThreshold}
              onChange={(e) =>
                setForm((p) => ({ ...p, freeDeliveryThreshold: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block font-sans text-xs font-medium uppercase tracking-wider">
              Low-Stock Alert Threshold
            </label>
            <input
              type="number"
              min="1"
              value={form.lowStockThreshold}
              onChange={(e) =>
                setForm((p) => ({ ...p, lowStockThreshold: Number(e.target.value) }))
              }
              className="w-full rounded-lg border border-border bg-background px-3.5 py-2 font-sans text-sm"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-full bg-primary text-primary-foreground px-7 py-3 font-sans text-xs font-medium tracking-[0.14em] uppercase hover:opacity-90 disabled:opacity-50"
      >
        {saving ? "Saving Settings…" : "Save Settings"}
      </button>
    </form>
  );
}
