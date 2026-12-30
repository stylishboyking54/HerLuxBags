import Link from "next/link";
import { SITE_BRAND } from "@/data/homepage";
import { Container } from "@/components/ui/container";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/icons";

/**
 * Footer matching @components/Footer.jsx:
 * Espresso background | 4-col grid: Brand+socials | Shop | Client care | Boutique card
 */
export function Footer() {
  const year = new Date().getFullYear();

  const shopLinks = [
    { label: "Handbags", href: "/shop?category=handbags" },
    { label: "Shoes", href: "/shop?category=shoes" },
    { label: "New arrivals", href: "/shop?filter=new" },
    { label: "Best sellers", href: "/shop" },
  ];

  const careLinks = [
    { label: "Track your order", href: "/track-order" },
    { label: "Order via WhatsApp", href: "/#social" },
    { label: "Delivery & returns", href: "/about" },
    { label: "Authenticity promise", href: "/about" },
  ];

  return (
    <footer className="bg-espresso text-primary-foreground pb-16 lg:pb-0">
      <Container className="py-10 lg:py-14">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-8">
          {/* Brand + social icons */}
          <div className="col-span-2 lg:col-span-4 flex flex-col gap-5">
            <span className="font-serif text-[26px] tracking-[0.22em] uppercase leading-none">
              {SITE_BRAND.name}
            </span>
            <p className="font-sans text-sm leading-[1.7] opacity-70 max-w-[300px]">
              {SITE_BRAND.description}
            </p>
            <div className="flex items-center gap-3 mt-1">
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 rounded-full border border-primary-foreground/25 flex items-center justify-center hover:border-primary-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a
                href="https://www.tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
                className="w-10 h-10 rounded-full border border-primary-foreground/25 flex items-center justify-center hover:border-primary-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <TikTokIcon className="h-4 w-4" />
              </a>
              <a
                href="https://wa.me/233557582114"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-10 h-10 rounded-full border border-primary-foreground/25 flex items-center justify-center hover:border-primary-foreground/60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Shop links */}
          <div className="lg:col-span-2 flex flex-col gap-3.5">
            <span className="font-sans text-xs tracking-[0.24em] uppercase opacity-50">
              Shop
            </span>
            {shopLinks.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                className="font-sans text-sm opacity-90 hover:opacity-100 hover:text-gold-soft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {l.label}
              </Link>
            ))}
          </div>

          {/* Client care links */}
          <div className="lg:col-span-3 flex flex-col gap-3.5">
            <span className="font-sans text-xs tracking-[0.24em] uppercase opacity-50">
              Client care
            </span>
            {careLinks.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                className="font-sans text-sm opacity-90 hover:opacity-100 hover:text-gold-soft transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {l.label}
              </Link>
            ))}
          </div>

          {/* Boutique Accra card */}
          <div className="col-span-2 lg:col-span-3 flex flex-col gap-3 bg-primary-foreground/5 rounded-xl p-6 border border-primary-foreground/10">
            <span className="font-sans text-xs tracking-[0.24em] uppercase opacity-60">
              Boutique Accra
            </span>
            <p className="font-sans text-sm opacity-85 leading-relaxed">
              {SITE_BRAND.boutique.address}
              <br />
              {SITE_BRAND.boutique.hours}
            </p>
            <a
              href="https://wa.me/233557582114"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex items-center justify-center gap-2 bg-accent text-accent-foreground rounded-full py-3 px-5 font-sans text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
            >
              <WhatsAppIcon className="h-4 w-4" />
              Chat on WhatsApp
            </a>
            <span className="font-sans text-xs opacity-50 text-center">
              {SITE_BRAND.whatsappNote}
            </span>
          </div>
        </div>
      </Container>

      <div className="border-t border-primary-foreground/12">
        <Container className="py-5 flex flex-col lg:flex-row justify-between gap-2">
          <span className="font-sans text-xs opacity-55">
            &copy; {year} {SITE_BRAND.name}. All rights reserved.
          </span>
          <span className="font-sans text-xs opacity-55">
            Secure checkout · Digital receipts · Nationwide delivery
          </span>
        </Container>
      </div>
    </footer>
  );
}
