"use client";

import Link from "next/link";
import { useState } from "react";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Container } from "@/components/ui/container";
import { formatPrice } from "@/lib/format";

interface TrackedOrder {
  orderReference: string;
  receiptNumber: string;
  receiptUrl: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryMethod: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  items: {
    id: string;
    product_name: string;
    sku: string;
    selected_color: string | null;
    selected_size: string | null;
    quantity: number;
    unit_price: number | string;
    total_price: number | string;
  }[];
}

const PROGRESS_STEPS = [
  { key: "pending", label: "Pending" },
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Processing" },
  { key: "ready_for_delivery", label: "Ready for Delivery" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export default function TrackOrderPage() {
  const [orderReference, setOrderReference] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderReference, phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Order not found.");
        setLoading(false);
        return;
      }
      setOrder(json as TrackedOrder);
    } catch {
      setError("Network error while checking order status.");
    } finally {
      setLoading(false);
    }
  };

  const activeStepIndex = order
    ? PROGRESS_STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1 bg-background py-10 lg:py-14">
        <Container className="max-w-3xl space-y-8">
          <div className="text-center space-y-2">
            <p className="font-sans text-[11px] tracking-[0.24em] uppercase text-accent">
              Client Concierge
            </p>
            <h1 className="font-serif text-3xl lg:text-4xl text-foreground">
              Track Your Order
            </h1>
            <p className="font-sans text-sm text-muted-foreground max-w-md mx-auto">
              Enter your order reference and the WhatsApp or phone number used at checkout.
            </p>
          </div>

          <form
            onSubmit={handleTrack}
            className="rounded-xl border border-border bg-card p-6 sm:p-8 space-y-4"
          >
            {error ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-xs text-red-700"
              >
                {error}
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="track-ref" className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                  Order Reference *
                </label>
                <input
                  id="track-ref"
                  type="text"
                  required
                  value={orderReference}
                  onChange={(e) => setOrderReference(e.target.value)}
                  placeholder="HLB-20261130-XXXXXX"
                  className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm uppercase focus:border-accent focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="track-phone" className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                  Phone / WhatsApp Number *
                </label>
                <input
                  id="track-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+233 24 000 0000"
                  className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-primary text-primary-foreground py-3 px-6 font-sans text-xs font-medium tracking-[0.16em] uppercase hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Checking Order…" : "Check Order Status"}
            </button>
          </form>

          {order ? (
            <div className="rounded-xl border border-border bg-card p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
                <div>
                  <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-accent">
                    {order.receiptNumber}
                  </p>
                  <h2 className="font-serif text-2xl text-foreground">
                    Order {order.orderReference}
                  </h2>
                  <p className="font-sans text-xs text-muted-foreground">
                    Placed on {new Date(order.createdAt).toLocaleString()}
                  </p>
                </div>

                <Link
                  href={order.receiptUrl}
                  className="inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground px-5 py-2.5 font-sans text-xs font-medium tracking-[0.12em] uppercase hover:opacity-90"
                >
                  View Digital Receipt
                </Link>
              </div>

              {order.status === "cancelled" ? (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-800">
                  This order has been cancelled.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {PROGRESS_STEPS.map((step, idx) => {
                    const reached = activeStepIndex >= idx;
                    return (
                      <div
                        key={step.key}
                        className={`rounded-lg border px-2.5 py-2 text-center font-sans text-[11px] font-medium ${
                          reached
                            ? "border-foreground bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                      >
                        {step.label}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans text-xs">
                <div className="rounded-lg bg-muted/40 p-4 space-y-1">
                  <p className="uppercase tracking-wider text-muted-foreground">Delivery</p>
                  <p className="text-sm font-medium text-foreground">{order.customerName}</p>
                  <p className="text-muted-foreground">{order.deliveryMethod}</p>
                  <p className="text-muted-foreground">{order.deliveryAddress}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-4 space-y-1">
                  <p className="uppercase tracking-wider text-muted-foreground">Payment &amp; Total</p>
                  <p className="text-sm font-medium text-foreground capitalize">
                    Payment: {order.paymentStatus}
                  </p>
                  <p className="text-muted-foreground">
                    Subtotal: {formatPrice(order.subtotal)} · Delivery:{" "}
                    {Number(order.deliveryFee) > 0
                      ? formatPrice(order.deliveryFee)
                      : "Negotiated on WhatsApp"}
                  </p>
                  <p className="font-serif text-lg text-foreground">
                    Total: {formatPrice(order.totalAmount)}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </Container>
      </main>
      <Footer />
    </div>
  );
}
