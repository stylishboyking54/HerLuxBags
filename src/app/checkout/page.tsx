"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckoutAuthModal,
  type CustomerProfilePrefill,
} from "@/components/checkout/checkout-auth-modal";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Container } from "@/components/ui/container";
import { WhatsAppIcon } from "@/components/ui/icons";
import { useCart } from "@/lib/cartContext";
import { DELIVERY_METHODS, GHANA_REGIONS, type DeliveryMethodId } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { isSupabaseConfigured, supabase } from "@/lib/supabaseClient";

interface OrderConfirmation {
  orderReference: string;
  receiptUrl?: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  items: {
    product_name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
    selected_color?: string | null;
    selected_size?: string | null;
  }[];
  whatsappMessage: string;
  whatsappUrl: string;
}

export default function CheckoutPage() {
  const {
    items,
    hydrated,
    deliveryMethod,
    setDeliveryMethod,
    subtotal,
    clearCart,
  } = useCart();

  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [region, setRegion] = useState<string>("Greater Accra");
  const [instructions, setInstructions] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);
  const [copied, setCopied] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isSignedInCustomer, setIsSignedInCustomer] = useState(false);

  const applyPrefill = (prefill: CustomerProfilePrefill) => {
    if (prefill.fullName) setFullName(prefill.fullName);
    if (prefill.whatsapp) setWhatsapp(prefill.whatsapp);
    if (prefill.address) setAddress(prefill.address);
    if (prefill.city) setCity(prefill.city);
    if (prefill.region) setRegion(prefill.region);
    setIsSignedInCustomer(true);
  };

  useEffect(() => {
    let cancelled = false;
    if (!isSupabaseConfigured()) {
      if (
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("guest") !== "1"
      ) {
        queueMicrotask(() => {
          if (!cancelled) setAuthModalOpen(true);
        });
      }
      return () => {
        cancelled = true;
      };
    }
    try {
      supabase.auth
        .getUser()
        .then(({ data }) => {
          if (cancelled) return;
          if (data.user) {
            const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
            applyPrefill({
              fullName: String(meta.full_name ?? meta.name ?? ""),
              whatsapp: String(meta.whatsapp ?? data.user.phone ?? ""),
              address: String(meta.address ?? ""),
              city: String(meta.city ?? ""),
              region: String(meta.region ?? "Greater Accra"),
            });
          } else if (
            typeof window !== "undefined" &&
            new URLSearchParams(window.location.search).get("guest") !== "1"
          ) {
            setAuthModalOpen(true);
          }
        })
        .catch(() => {
          // ignore
        });
    } catch {
      // ignore
    }
    return () => {
      cancelled = true;
    };
  }, []);

  const validateClient = () => {
    const errors: Record<string, string> = {};
    if (fullName.trim().length < 2) errors.fullName = "Please enter your full name.";
    const normalizedPhone = whatsapp.replace(/[\s\-()]/g, "");
    if (!/^\+?[0-9]{9,15}$/.test(normalizedPhone)) {
      errors.whatsapp = "Please enter a valid WhatsApp number (e.g. +233240000000).";
    }
    if (address.trim().length < 4) errors.address = "Please enter your delivery address.";
    if (city.trim().length < 2) errors.city = "Please enter your city or town.";
    if (!region.trim()) errors.region = "Please select a region.";
    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const errors = validateClient();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (items.length === 0) {
      setSubmitError("Your shopping bag is empty.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          whatsapp: whatsapp.trim(),
          address: address.trim(),
          city: city.trim(),
          region: region.trim(),
          deliveryMethod,
          instructions: instructions.trim(),
          cart: items.map((item) => ({
            productId: item.productId,
            slug: item.slug,
            quantity: item.quantity,
            selectedColor: item.selectedColor,
            selectedSize: item.selectedSize,
          })),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        setSubmitError(json.error || "Unable to submit your order. Please verify your details.");
        setSubmitting(false);
        return;
      }

      setConfirmation(json as OrderConfirmation);
      clearCart();
    } catch {
      setSubmitError("Network error while placing your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyMessage = async () => {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(confirmation.whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1 bg-background py-8 lg:py-12">
        <Container className="space-y-8">
          {confirmation ? (
            <div className="max-w-2xl mx-auto rounded-xl border border-border bg-card p-6 sm:p-8 space-y-6">
              <div className="space-y-2 border-b border-border pb-5">
                <span className="inline-block rounded-full bg-amber-100 text-amber-900 px-3 py-1 font-sans text-[11px] font-medium uppercase tracking-wider">
                  Order Pending Confirmation
                </span>
                <h1 className="font-serif text-3xl text-foreground">
                  Thank you, {fullName}
                </h1>
                <p className="font-sans text-sm text-muted-foreground">
                  Your order reference is{" "}
                  <span className="font-semibold text-foreground">
                    {confirmation.orderReference}
                  </span>
                  . Send your prepared WhatsApp order message below to finalize dispatch with our Accra concierge.
                </p>
              </div>

              <div className="space-y-2 font-sans text-sm">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Verified Order Summary
                </p>
                <div className="rounded-lg border border-border divide-y divide-border">
                  {confirmation.items.map((li, idx) => (
                    <div key={idx} className="p-3 flex justify-between gap-4">
                      <div>
                        <p className="font-medium text-foreground">
                          {li.quantity} &times; {li.product_name}
                        </p>
                        {(li.selected_color || li.selected_size) ? (
                          <p className="text-xs text-muted-foreground">
                            {[li.selected_color, li.selected_size].filter(Boolean).join(" · ")}
                          </p>
                        ) : null}
                      </div>
                      <span className="font-medium">{formatPrice(li.total_price)}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 space-y-1">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatPrice(confirmation.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Delivery</span>
                    <span>Negotiated on WhatsApp</span>
                  </div>
                  <div className="flex justify-between font-serif text-xl text-foreground border-t border-border pt-2">
                    <span>Total Due</span>
                    <span>{formatPrice(confirmation.totalAmount)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-sans text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Prepared WhatsApp Message
                  </p>
                  <button
                    type="button"
                    onClick={copyMessage}
                    className="font-sans text-xs text-accent underline underline-offset-4"
                  >
                    {copied ? "Copied!" : "Copy message"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap rounded-lg border border-border bg-background p-4 font-sans text-xs text-foreground leading-relaxed">
                  {confirmation.whatsappMessage}
                </pre>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a
                  href={confirmation.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 rounded-full bg-[#1FA855] text-white py-3.5 px-6 font-sans text-xs font-medium tracking-[0.14em] uppercase hover:opacity-95"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>Send Order on WhatsApp</span>
                </a>
                {confirmation.receiptUrl ? (
                  <Link
                    href={confirmation.receiptUrl}
                    className="flex-1 flex items-center justify-center rounded-full bg-primary text-primary-foreground py-3.5 px-6 font-sans text-xs font-medium tracking-[0.14em] uppercase hover:opacity-90"
                  >
                    View Digital Receipt
                  </Link>
                ) : null}
                <Link
                  href="/shop"
                  className="flex-1 flex items-center justify-center rounded-full border border-border bg-background py-3.5 px-6 font-sans text-xs font-medium tracking-[0.14em] uppercase text-foreground hover:bg-muted"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
                <div className="space-y-1.5">
                  <p className="font-sans text-[11px] tracking-[0.24em] uppercase text-accent">
                    Concierge Checkout
                  </p>
                  <h1 className="font-serif text-3xl lg:text-4xl text-foreground">
                    Delivery Details
                  </h1>
                </div>
                <Link
                  href="/cart"
                  className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-foreground underline underline-offset-8 decoration-accent decoration-2 hover:text-accent"
                >
                  &larr; Back to Bag
                </Link>
              </div>

              {!hydrated ? (
                <div className="rounded-xl border border-border bg-card p-12 text-center font-sans text-sm text-muted-foreground">
                  Loading checkout…
                </div>
              ) : items.length === 0 ? (
                <div className="rounded-xl border border-border bg-card p-10 text-center space-y-4">
                  <h2 className="font-serif text-2xl text-foreground">Your bag is empty</h2>
                  <p className="font-sans text-sm text-muted-foreground">
                    Add at least one piece before proceeding to checkout.
                  </p>
                  <Link
                    href="/shop"
                    className="inline-block rounded-full bg-primary text-primary-foreground px-7 py-3 font-sans text-xs font-medium uppercase tracking-[0.14em]"
                  >
                    Explore Shop
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Checkout Form */}
                  <form
                    onSubmit={handleSubmit}
                    noValidate
                    className="lg:col-span-7 rounded-xl border border-border bg-card p-6 sm:p-8 space-y-5"
                  >
                    {isSignedInCustomer ? (
                      <div className="rounded-lg border border-accent/40 bg-muted/40 px-4 py-2.5 font-sans text-xs text-foreground">
                        Signed in — your saved details have been auto-filled. You can edit any field below.
                      </div>
                    ) : null}

                    {submitError ? (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-sans text-xs text-red-700"
                      >
                        {submitError}
                      </div>
                    ) : null}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label htmlFor="checkout-name" className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                          Customer Full Name *
                        </label>
                        <input
                          id="checkout-name"
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            setFieldErrors((p) => ({ ...p, fullName: "" }));
                          }}
                          placeholder="Ama Mensah"
                          className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                        />
                        {fieldErrors.fullName ? (
                          <p className="font-sans text-xs text-red-600">{fieldErrors.fullName}</p>
                        ) : null}
                      </div>

                      <div className="sm:col-span-2 space-y-1.5">
                        <label htmlFor="checkout-whatsapp" className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                          WhatsApp Number *
                        </label>
                        <input
                          id="checkout-whatsapp"
                          type="tel"
                          required
                          value={whatsapp}
                          onChange={(e) => {
                            setWhatsapp(e.target.value);
                            setFieldErrors((p) => ({ ...p, whatsapp: "" }));
                          }}
                          placeholder="+233 24 000 0000"
                          className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                        />
                        {fieldErrors.whatsapp ? (
                          <p className="font-sans text-xs text-red-600">{fieldErrors.whatsapp}</p>
                        ) : null}
                      </div>

                      <div className="sm:col-span-2 space-y-1.5">
                        <label htmlFor="checkout-address" className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                          Delivery Address *
                        </label>
                        <input
                          id="checkout-address"
                          type="text"
                          required
                          value={address}
                          onChange={(e) => {
                            setAddress(e.target.value);
                            setFieldErrors((p) => ({ ...p, address: "" }));
                          }}
                          placeholder="House / Street / Landmark (e.g. 14 Lagos Ave, East Legon)"
                          className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                        />
                        {fieldErrors.address ? (
                          <p className="font-sans text-xs text-red-600">{fieldErrors.address}</p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="checkout-city" className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                          City or Town *
                        </label>
                        <input
                          id="checkout-city"
                          type="text"
                          required
                          value={city}
                          onChange={(e) => {
                            setCity(e.target.value);
                            setFieldErrors((p) => ({ ...p, city: "" }));
                          }}
                          placeholder="Accra / Kumasi / Takoradi"
                          className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                        />
                        {fieldErrors.city ? (
                          <p className="font-sans text-xs text-red-600">{fieldErrors.city}</p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="checkout-region" className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                          Region *
                        </label>
                        <select
                          id="checkout-region"
                          required
                          value={region}
                          onChange={(e) => {
                            setRegion(e.target.value);
                            setFieldErrors((p) => ({ ...p, region: "" }));
                          }}
                          className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                        >
                          {GHANA_REGIONS.map((reg) => (
                            <option key={reg} value={reg}>
                              {reg}
                            </option>
                          ))}
                        </select>
                        {fieldErrors.region ? (
                          <p className="font-sans text-xs text-red-600">{fieldErrors.region}</p>
                        ) : null}
                      </div>
                    </div>

                    {/* Delivery Method */}
                    <div className="space-y-2 pt-1">
                      <span className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                        Delivery Method *
                      </span>
                      <div className="space-y-2.5">
                        {DELIVERY_METHODS.map((method) => {
                          const active = deliveryMethod === method.id;
                          return (
                            <label
                              key={method.id}
                              className={`flex items-start justify-between gap-3 rounded-lg border p-3.5 cursor-pointer transition-colors ${
                                active
                                  ? "border-foreground bg-muted/40"
                                  : "border-border bg-background hover:border-accent"
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <input
                                  type="radio"
                                  name="deliveryMethod"
                                  value={method.id}
                                  checked={active}
                                  onChange={() =>
                                    setDeliveryMethod(method.id as DeliveryMethodId)
                                  }
                                  className="mt-1 accent-espresso"
                                />
                                <div>
                                  <p className="font-sans text-sm font-medium text-foreground">
                                    {method.label}
                                  </p>
                                  <p className="font-sans text-xs text-muted-foreground">
                                    {method.description}
                                  </p>
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Optional Instructions */}
                    <div className="space-y-1.5">
                      <label htmlFor="checkout-instructions" className="block font-sans text-xs font-medium uppercase tracking-[0.12em]">
                        Delivery Instructions (optional)
                      </label>
                      <textarea
                        id="checkout-instructions"
                        rows={3}
                        value={instructions}
                        onChange={(e) => setInstructions(e.target.value)}
                        placeholder="Gate code, preferred delivery time, or gift wrapping note…"
                        className="w-full rounded-lg border border-border bg-background px-3.5 py-2.5 font-sans text-sm focus:border-accent focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-full bg-primary text-primary-foreground py-3.5 px-6 font-sans text-xs font-medium tracking-[0.16em] uppercase hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      {submitting ? "Verifying Stock & Creating Order…" : "Place Pending Order"}
                    </button>
                  </form>

                  {/* Checkout Summary */}
                  <aside className="lg:col-span-5 rounded-xl border border-border bg-card p-6 space-y-5">
                    <h2 className="font-serif text-2xl text-foreground">Order Summary</h2>

                    <div className="divide-y divide-border">
                      {items.map((item) => (
                        <div key={item.key} className="py-3 flex items-center gap-3">
                          <div className="relative h-14 w-14 rounded-lg overflow-hidden bg-muted border border-border shrink-0">
                            <Image
                              src={item.imageUrl}
                              alt={item.name}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-serif text-sm text-foreground truncate">
                              {item.name}
                            </p>
                            <p className="font-sans text-xs text-muted-foreground">
                              Qty {item.quantity}
                              {item.selectedSize ? ` · ${item.selectedSize}` : ""}
                            </p>
                          </div>
                          <span className="font-sans text-sm font-medium text-foreground">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 border-t border-border pt-4 font-sans text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span>{formatPrice(subtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Delivery</span>
                        <span>Negotiated on WhatsApp</span>
                      </div>
                      <div className="flex justify-between border-t border-border pt-3 font-serif text-xl text-foreground">
                        <span>Total (items)</span>
                        <span>{formatPrice(subtotal)}</span>
                      </div>
                    </div>

                    <p className="font-sans text-[11px] text-muted-foreground leading-relaxed">
                      Prices and stock availability are verified directly against our database when you submit. Orders remain pending until confirmed with our WhatsApp concierge.
                    </p>
                  </aside>
                </div>
              )}
            </>
          )}
        </Container>
      </main>
      <Footer />
      <CheckoutAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onGuestContinue={() => setAuthModalOpen(false)}
        onAuthenticated={(prefill) => {
          applyPrefill(prefill);
          setAuthModalOpen(false);
        }}
      />
    </div>
  );
}
