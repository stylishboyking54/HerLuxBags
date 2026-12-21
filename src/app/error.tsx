"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[HerLuxBags] unhandled render error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex-1 py-16 lg:py-24">
        <Container className="max-w-lg space-y-6 text-center">
          <p className="font-sans text-[11px] tracking-[0.24em] uppercase text-accent">
            Temporarily Unavailable
          </p>
          <h1 className="font-serif text-3xl lg:text-4xl text-foreground">
            We could not load the collection
          </h1>
          <p className="font-sans text-sm text-muted-foreground">
            Our catalogue service is not responding right now. Your cart and any
            order you have placed are safe. Please try again in a moment.
          </p>

          {error.digest ? (
            <p className="font-sans text-xs text-muted-foreground/70">
              Reference: {error.digest}
            </p>
          ) : null}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={reset}
              className="rounded-full bg-primary text-primary-foreground px-6 py-3 font-sans text-xs font-medium tracking-[0.14em] uppercase hover:opacity-90"
            >
              Try again
            </button>
            <Link
              href="/"
              className="rounded-full border border-border px-6 py-3 font-sans text-xs font-medium tracking-[0.14em] uppercase text-foreground hover:border-accent"
            >
              Return home
            </Link>
          </div>
        </Container>
      </main>
    </div>
  );
}