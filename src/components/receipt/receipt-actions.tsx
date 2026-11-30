"use client";

import Link from "next/link";

export function ReceiptActions() {
  return (
    <div className="print:hidden flex flex-wrap items-center justify-between gap-3 mb-6">
      <Link
        href="/track-order"
        className="font-sans text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground underline underline-offset-4"
      >
        &larr; Track Another Order
      </Link>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-full bg-primary text-primary-foreground px-5 py-2.5 font-sans text-xs font-medium tracking-[0.14em] uppercase hover:opacity-90"
        >
          Print / Save as PDF
        </button>
      </div>
    </div>
  );
}
