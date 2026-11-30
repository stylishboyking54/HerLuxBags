"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ReceiptUnlockForm({ orderReference }: { orderReference: string }) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderReference, phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Verification failed.");
        setLoading(false);
        return;
      }

      router.replace(json.receiptUrl);
      router.refresh();
    } catch {
      setError("Network error while verifying receipt access.");
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-md mx-auto rounded-xl border border-border bg-card p-6 sm:p-8 space-y-4"
    >
      <div className="space-y-1">
        <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-accent">
          Protected Digital Receipt
        </p>
        <h1 className="font-serif text-2xl text-foreground">
          Verify Phone Number
        </h1>
        <p className="font-sans text-xs text-muted-foreground">
          Enter the WhatsApp / phone number used on order{" "}
          <span className="font-medium text-foreground">{orderReference}</span> to view your receipt.
        </p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-sans text-xs text-red-700">
          {error}
        </div>
      ) : null}

      <input
        type="tel"
        required
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="+233 24 000 0000"
        className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
      />

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-primary text-primary-foreground py-3 px-6 font-sans text-xs font-medium tracking-[0.14em] uppercase hover:opacity-90 disabled:opacity-50"
      >
        {loading ? "Verifying…" : "View Digital Receipt"}
      </button>
    </form>
  );
}
