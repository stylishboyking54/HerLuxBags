"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckoutAuthModal } from "@/components/checkout/checkout-auth-modal";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { Container } from "@/components/ui/container";
import { ArrowRightIcon, ShoppingBagIcon } from "@/components/ui/icons";
import { useCart } from "@/lib/cartContext";
import { DELIVERY_METHODS } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";
import { supabase } from "@/lib/supabaseClient";

export default function CartPage() {
  const router = useRouter();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);
  const {
    items,
    hydrated,
    itemCount,
    deliveryMethod,
    setDeliveryMethod,
    updateQuantity,
    removeItem,
    clearCart,
    subtotal,
    deliveryFee,
    total,
  } = useCart();

  const freeThreshold = 1500;
  const remainingForFree = Math.max(0, freeThreshold - subtotal);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1 bg-background py-8 lg:py-12">
        <Container className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-5">
            <div className="space-y-1.5">
              <p className="font-sans text-[11px] tracking-[0.24em] uppercase text-accent">
                Your Selection
              </p>
              <h1 className="font-serif text-3xl lg:text-4xl text-foreground">
                Shopping Bag {hydrated && itemCount > 0 ? `(${itemCount})` : ""}
              </h1>
            </div>
            <Link
              href="/shop"
              className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-foreground underline underline-offset-8 decoration-accent decoration-2 hover:text-accent"
            >
              Continue shopping
            </Link>
          </div>

          {!hydrated ? (
            <div className="rounded-xl border border-border bg-card p-12 text-center font-sans text-sm text-muted-foreground">
              Loading your shopping bag…
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-10 sm:p-14 text-center space-y-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-muted flex items-center justify-center text-accent">
                <ShoppingBagIcon className="h-5 w-5" />
              </div>
              <h2 className="font-serif text-2xl text-foreground">Your bag is currently empty</h2>
              <p className="font-sans text-sm text-muted-foreground max-w-md mx-auto">
                Explore our curated handbags and sculpted heels from Accra, ready for nationwide delivery.
              </p>
              <div className="pt-2">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-7 py-3 font-sans text-xs font-medium tracking-[0.14em] uppercase hover:opacity-90"
                >
                  <span>Browse Collection</span>
                  <ArrowRightIcon className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Bag Items */}
              <div className="lg:col-span-7 space-y-4">
                <div className="rounded-xl border border-border bg-card px-4 py-3 font-sans text-xs text-muted-foreground">
                  Delivery fee will be negotiated after sale based on your location and preferred courier.
                </div>

                <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                    >
                      <Link
                        href={`/products/${item.slug}`}
                        className="relative h-24 w-24 rounded-lg overflow-hidden bg-muted border border-border shrink-0"
                      >
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 space-y-1">
                        <Link
                          href={`/products/${item.slug}`}
                          className="font-serif text-lg text-foreground hover:text-accent transition-colors block truncate"
                        >
                          {item.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 font-sans text-xs text-muted-foreground">
                          <span>{formatPrice(item.price)} each</span>
                          {item.selectedColor ? (
                            <span className="inline-flex items-center gap-1">
                              &middot; Finish
                              <span
                                className="inline-block h-3 w-3 rounded-full border border-border"
                                style={{ backgroundColor: item.selectedColor }}
                              />
                            </span>
                          ) : null}
                          {item.selectedSize ? <span>&middot; {item.selectedSize}</span> : null}
                        </div>

                        <div className="flex items-center gap-4 pt-2">
                          <div className="inline-flex items-center rounded-full border border-border bg-background px-2 py-1">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${item.name}`}
                              onClick={() => updateQuantity(item.key, item.quantity - 1)}
                              className="h-7 w-7 flex items-center justify-center text-foreground hover:text-accent"
                            >
                              &minus;
                            </button>
                            <span className="w-8 text-center font-sans text-xs font-medium">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${item.name}`}
                              onClick={() => updateQuantity(item.key, item.quantity + 1)}
                              className="h-7 w-7 flex items-center justify-center text-foreground hover:text-accent"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            className="font-sans text-xs text-muted-foreground hover:text-red-700 underline underline-offset-4"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="sm:text-right shrink-0">
                        <p className="font-sans text-base font-medium text-foreground">
                          {formatPrice(item.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-1">
                  <button
                    type="button"
                    onClick={clearCart}
                    className="font-sans text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
                  >
                    Clear shopping bag
                  </button>
                  <Link
                    href="/shop"
                    className="font-sans text-xs font-medium text-foreground hover:text-accent"
                  >
                    + Add another piece
                  </Link>
                </div>
              </div>

              {/* Order Summary */}
              <aside className="lg:col-span-5 rounded-xl border border-border bg-card p-6 space-y-5">
                <h2 className="font-serif text-2xl text-foreground">Order Summary</h2>

                <div className="space-y-2.5">
                  <p className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    Estimated Delivery Method
                  </p>
                  <div className="space-y-2">
                    {DELIVERY_METHODS.map((method) => {
                      const active = deliveryMethod === method.id;
                      const effectiveFee =
                        method.id === "boutique_pickup" || subtotal >= freeThreshold
                          ? 0
                          : method.baseFee;
                      return (
                        <label
                          key={method.id}
                          className={`flex items-start justify-between gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                            active
                              ? "border-foreground bg-muted/40"
                              : "border-border bg-background hover:border-accent"
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <input
                              type="radio"
                              name="cart-delivery"
                              checked={active}
                              onChange={() => setDeliveryMethod(method.id)}
                              className="mt-1 accent-espresso"
                            />
                            <div>
                              <p className="font-sans text-xs font-medium text-foreground">
                                {method.label}
                              </p>
                              <p className="font-sans text-[11px] text-muted-foreground">
                                {method.eta}
                              </p>
                            </div>
                          </div>
                          <span className="font-sans text-xs font-medium text-foreground shrink-0">
                            {effectiveFee === 0 ? "Free" : formatPrice(effectiveFee)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 border-t border-border pt-4 font-sans text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium text-foreground">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delivery fee</span>
                    <span className="font-medium text-foreground">Negotiated after sale</span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-3 font-serif text-xl text-foreground">
                    <span>Estimated Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    disabled={checkingAuth}
                    onClick={async () => {
                      setCheckingAuth(true);
                      try {
                        const { data } = await supabase.auth.getUser();
                        if (data.user) {
                          router.push("/checkout");
                        } else {
                          setAuthModalOpen(true);
                        }
                      } catch {
                        setAuthModalOpen(true);
                      } finally {
                        setCheckingAuth(false);
                      }
                    }}
                    className="w-full flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground py-3.5 px-6 font-sans text-xs font-medium tracking-[0.16em] uppercase hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    <span>{checkingAuth ? "Checking…" : "Proceed to Checkout"}</span>
                    <ArrowRightIcon className="h-4 w-4" />
                  </button>
                  <Link
                    href="/shop"
                    className="w-full flex items-center justify-center rounded-full border border-border bg-background py-3 px-6 font-sans text-xs font-medium tracking-[0.14em] uppercase text-foreground hover:bg-muted transition-colors"
                  >
                    Continue Shopping
                  </Link>
                </div>

                <p className="font-sans text-[11px] text-muted-foreground text-center leading-relaxed">
                  Stock is verified at checkout. Orders are confirmed via WhatsApp concierge with a digital receipt.
                </p>
              </aside>
            </div>
          )}
        </Container>
      </main>
      <Footer />
      <CheckoutAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onGuestContinue={() => {
          setAuthModalOpen(false);
          router.push("/checkout?guest=1");
        }}
        onAuthenticated={() => {
          setAuthModalOpen(false);
          router.push("/checkout");
        }}
      />
    </div>
  );
}
