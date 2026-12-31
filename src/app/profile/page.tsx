import Link from "next/link";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { CustomerAccountCard } from "@/components/profile/customer-account-card";
import { Container } from "@/components/ui/container";
import { SITE_BRAND } from "@/data/homepage";

export default function ProfilePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1 bg-background py-10 lg:py-14 pb-24 lg:pb-14">
        <Container className="max-w-3xl space-y-8">
          <div className="space-y-1.5 border-b border-border pb-5">
            <p className="font-sans text-[11px] tracking-[0.24em] uppercase text-accent">
              Client Account &amp; Care
            </p>
            <h1 className="font-serif text-3xl lg:text-4xl text-foreground">
              Your HerLuxBags Profile
            </h1>
            <p className="font-sans text-sm text-muted-foreground">
              Track your orders, manage your shopping bag, or reach our Accra concierge.
            </p>
          </div>

          <CustomerAccountCard />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              href="/track-order"
              className="rounded-xl border border-border bg-card p-6 hover:border-accent transition-colors space-y-2"
            >
              <p className="font-sans text-xs uppercase tracking-[0.16em] text-accent">
                Orders &amp; Receipts
              </p>
              <h2 className="font-serif text-xl text-foreground">Track Your Order</h2>
              <p className="font-sans text-xs text-muted-foreground">
                Check delivery status and download your digital receipt using your order reference.
              </p>
            </Link>

            <Link
              href="/cart"
              className="rounded-xl border border-border bg-card p-6 hover:border-accent transition-colors space-y-2"
            >
              <p className="font-sans text-xs uppercase tracking-[0.16em] text-accent">
                Saved Selection
              </p>
              <h2 className="font-serif text-xl text-foreground">Shopping Bag</h2>
              <p className="font-sans text-xs text-muted-foreground">
                Review your selected handbags and shoes and proceed to concierge checkout.
              </p>
            </Link>

            <Link
              href="/contact"
              className="rounded-xl border border-border bg-card p-6 hover:border-accent transition-colors space-y-2"
            >
              <p className="font-sans text-xs uppercase tracking-[0.16em] text-accent">
                Boutique Accra
              </p>
              <h2 className="font-serif text-xl text-foreground">WhatsApp Concierge</h2>
              <p className="font-sans text-xs text-muted-foreground">
                {SITE_BRAND.boutique.address} &middot; {SITE_BRAND.boutique.hours}
              </p>
            </Link>

            <Link
              href="/admin/login"
              className="rounded-xl border border-border bg-card p-6 hover:border-accent transition-colors space-y-2"
            >
              <p className="font-sans text-xs uppercase tracking-[0.16em] text-accent">
                Staff Portal
              </p>
              <h2 className="font-serif text-xl text-foreground">Admin Sign In</h2>
              <p className="font-sans text-xs text-muted-foreground">
                Authorized HerLuxBags administrators only.
              </p>
            </Link>
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
