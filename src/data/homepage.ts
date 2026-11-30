import type { CategoryItem, NavLink, Product, SocialChannel } from "@/types/store";

export const SITE_BRAND = {
  name: "HerLuxBags",
  tagline: "Accra • Ghana",
  description:
    "Curated handbags and heels for the modern woman. Sourced with care, delivered with grace across Ghana.",
  deliveryThreshold: "GH₵1,500",
  boutique: {
    address: "East Legon, Accra",
    hours: "Tue – Sat, 10am – 7pm",
    note: "Walk-ins welcome · VIP fittings by appointment",
  },
  whatsappNote: "Replies in under 1 hour",
} as const;

export const NAV_LINKS: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Handbags", href: "/shop?category=handbags" },
  { label: "Shoes", href: "/shop?category=shoes" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const HERO_CONTENT = {
  eyebrow: "New season — Accra boutique",
  headline: "Quiet luxury, made for her.",
  description:
    "Structured handbags and sculpted heels, curated in small batches and delivered with a digital receipt.",
  primaryCta: { label: "Shop the collection", href: "/shop" },
  secondaryCta: { label: "WhatsApp us", href: "#social" },
  imageSrc: "/images/hero-editorial.jpg",
  imageAlt:
    "Structured espresso leather handbag and ivory slingback heels on warm travertine stone — HerLuxBags editorial",
  heroPieceLabel: "Aurelia Top-Handle Tote — GH₵1,850",
  heroPieceHref: "/products/aurelia-top-handle-tote",
  stats: [
    { value: "2.4k+", label: "Happy clients" },
    { value: "4.9★", label: "TikTok reviews" },
    { value: "48h", label: "Nationwide" },
  ],
} as const;

export const CATEGORY_ITEMS: CategoryItem[] = [
  {
    id: "handbags",
    title: "Handbags",
    eyebrow: "24 pieces",
    description:
      "Structured top-handles, sleek box crossbodies, and crescent silhouettes with brushed soft-gold hardware.",
    itemCountLabel: "Totes · Crossbodies · Crescent",
    imageSrc: "/images/product-bag-seraphina.jpg",
    imageAlt: "Seraphina deep espresso crossbody on travertine stone",
    href: "/shop?category=handbags",
  },
  {
    id: "shoes",
    title: "Shoes",
    eyebrow: "18 pieces",
    description:
      "Pointed leather slingbacks and architectural evening sandals crafted for clean lines and poised comfort.",
    itemCountLabel: "Slingbacks · Heels · Sandals",
    imageSrc: "/images/product-shoe-celeste.jpg",
    imageAlt: "Celeste ivory pointed-toe slingback heels on cream stone",
    href: "/shop?category=shoes",
  },
];

/**
 * Temporary demo catalog — Stage 1 visual preview.
 * Replaced by Supabase PostgreSQL queries in subsequent stages.
 */
export const DEMO_PRODUCTS: Product[] = [
  {
    id: "prod-aurelia-tote",
    slug: "aurelia-top-handle-tote",
    name: "Aurelia Top-Handle Tote",
    subtitle: "Pebbled ivory calfskin · brushed soft-gold clasp",
    description:
      "Structured pebbled calfskin tote with suede-lined interior, gold-tone turn-lock hardware, and a detachable shoulder strap. Sized effortlessly for daily essentials, tablet, and evening touch-ups.",
    category: "handbags",
    price: 1850,
    imageSrc: "/images/product-bag-aurelia.jpg",
    imageAlt: "Aurelia structured warm ivory leather top-handle tote bag",
    badge: "Best seller",
    colorOptions: ["#F5F0E8", "#B89A70", "#24211F"],
    featured: true,
    material: "Full-grain pebbled calfskin",
    dimensions: "28 × 21 × 12 cm",
    hardware: "Brushed soft-gold clasp",
  },
  {
    id: "prod-seraphina-box",
    slug: "seraphina-box-crossbody",
    name: "Seraphina Box Crossbody",
    subtitle: "Smooth espresso calfskin · fine gold chain strap",
    description:
      "Crisp architectural box bag crafted in deep espresso calfskin with a delicate gold chain strap and dual interior card slots. Transitions seamlessly from daytime tailored looks to dinner.",
    category: "handbags",
    price: 1650,
    compareAtPrice: 1850,
    imageSrc: "/images/product-bag-seraphina.jpg",
    imageAlt: "Seraphina deep charcoal espresso leather box crossbody bag",
    badge: "Low stock",
    colorOptions: ["#24211F", "#B89A70"],
    featured: true,
    material: "Smooth box calfskin",
    dimensions: "22 × 16 × 8 cm",
    hardware: "Champagne gold chain & clasp",
  },
  {
    id: "prod-celeste-slingback",
    slug: "celeste-pointed-slingback",
    name: "Celeste Pointed Slingback",
    subtitle: "Ivory leather kitten heel · delicate gold buckle",
    description:
      "Elongated pointed-toe slingback crafted from supple ivory nappa leather with a cushioned footbed and 55mm sculpted kitten heel for all-day poise.",
    category: "shoes",
    price: 1280,
    imageSrc: "/images/product-shoe-celeste.jpg",
    imageAlt: "Celeste warm ivory pointed-toe leather slingback heels",
    badge: "Best seller",
    colorOptions: ["#F5F0E8", "#24211F"],
    featured: true,
    material: "Supple nappa calf leather",
    dimensions: "55mm sculpted heel · EU 37–42",
    hardware: "Brushed gold micro-buckle",
  },
  {
    id: "prod-noire-sandal",
    slug: "noire-architectural-sandal",
    name: "Noire Architectural Sandal",
    subtitle: "Strappy charcoal evening heel · subtle gold hardware",
    description:
      "Minimalist crisscross evening sandal in deep charcoal calfskin with slender ankle straps and a balanced 90mm architectural heel.",
    category: "shoes",
    price: 1420,
    imageSrc: "/images/product-shoe-noire.jpg",
    imageAlt: "Noire deep charcoal strappy leather evening heeled sandals",
    badge: "Limited",
    colorOptions: ["#24211F", "#B89A70"],
    featured: true,
    material: "Italian calfskin & leather sole",
    dimensions: "90mm heel · EU 37–42",
    hardware: "Gold ankle buckle",
  },
  {
    id: "prod-lumiere-crescent",
    slug: "lumiere-crescent-shoulder",
    name: "Lumière Crescent Shoulder",
    subtitle: "Warm champagne calfskin · adjustable equestrian strap",
    description:
      "Fluid curved crescent silhouette with an adjustable equestrian buckle strap and soft-gold ring hardware. Designed to tuck neatly under the arm.",
    category: "handbags",
    price: 1550,
    imageSrc: "/images/product-bag-lumiere.jpg",
    imageAlt: "Lumiere champagne crescent leather shoulder bag",
    badge: "New",
    colorOptions: ["#D5C0A3", "#F5F0E8", "#24211F"],
    isNewArrival: true,
    material: "Semi-aniline calfskin",
    dimensions: "26 × 18 × 7 cm",
    hardware: "Brushed gold equestrian rings",
  },
];

export const FEATURED_PRODUCTS = DEMO_PRODUCTS.filter((p) => p.featured);
export const NEW_ARRIVAL_SPOTLIGHT = DEMO_PRODUCTS.find((p) => p.isNewArrival)!;

export const NEW_ARRIVAL_PAIRINGS = [
  {
    id: "pairing-celeste",
    slug: "celeste-pointed-slingback",
    categoryLabel: "Footwear Pairing",
    title: "Celeste Pointed Slingback",
    note: "Ivory leather balances champagne tones effortlessly.",
    price: 1280,
    imageSrc: "/images/product-shoe-celeste.jpg",
    imageAlt: "Celeste ivory slingback kitten heels",
  },
  {
    id: "pairing-aurelia",
    slug: "aurelia-top-handle-tote",
    categoryLabel: "Day-to-Evening Carry",
    title: "Aurelia Top-Handle Tote",
    note: "Architectural structure for weekday polish.",
    price: 1850,
    imageSrc: "/images/product-bag-aurelia.jpg",
    imageAlt: "Aurelia warm ivory structured leather handbag",
  },
] as const;

export const BRAND_STORY = {
  eyebrow: "Our Story",
  headline: "Luxury that started on WhatsApp Status.",
  paragraphs: [
    "HerLuxBags grew from late-night Status drops to an Accra boutique loved for honest photos, fair prices, and receipts with every order.",
    "Today, our online flagship brings that same personal concierge intimacy into an unhurried digital showroom — where tactile silhouettes, warm neutral palettes, and enduring craftsmanship take centre stage.",
  ],
  pillars: [
    {
      icon: "eye",
      label: "What you see is what ships",
      detail:
        "Natural-light photos, video confirmation, and honest notes on sizing and leather before you pay.",
    },
    {
      icon: "receipt",
      label: "Receipt with every order",
      detail:
        "Digital receipts with order ID, authenticity note and exchange window — keep them forever.",
    },
    {
      icon: "heart",
      label: "Human WhatsApp care",
      detail:
        "Real styling advice, size help, and delivery updates from our Accra team.",
    },
  ],
  imageSrc: "/images/brand-atelier.jpg",
  imageAlt:
    "Close-up of fine ivory and espresso leather craftsmanship with brushed champagne gold clasp",
  boutique: {
    eyebrow: "Visit the boutique",
    headline: "Try it on in East Legon. Coffee is on us.",
    body: "East Legon, Accra. Tue – Sat, 10am – 7pm. Walk-ins welcome, appointments for VIP fittings.",
    imageSrc: "/images/brand-atelier.jpg",
    imageAlt: "HerLuxBags boutique interior",
  },
} as const;

export const SOCIAL_CHANNELS: SocialChannel[] = [
  {
    id: "whatsapp",
    name: "WhatsApp Concierge",
    handle: "@HerLuxBags",
    eyebrow: "Direct Inquiries & Status Drops",
    description:
      "Message our concierge for close-up videos, styling guidance, and instant availability alerts shared first on Status.",
    ctaLabel: "WhatsApp us",
    href: "#social",
  },
  {
    id: "tiktok",
    name: "TikTok Style Edits",
    handle: "@herluxbags",
    eyebrow: "Runway & Unboxing Reels",
    description:
      "Watch texture close-ups, day-to-evening pairing inspiration, and new bag and heel unboxings as they arrive.",
    ctaLabel: "Follow on TikTok",
    href: "https://www.tiktok.com",
  },
  {
    id: "instagram",
    name: "Instagram Lookbook",
    handle: "@herluxbags",
    eyebrow: "Editorial Archive",
    description:
      "Explore seasonal moodboards, client styling moments, and curated capsule releases from the HerLuxBags wardrobe.",
    ctaLabel: "View Lookbook",
    href: "https://www.instagram.com",
  },
];

export const SOCIAL_FEED_IMAGES = [
  {
    src: "/images/product-bag-aurelia.jpg",
    alt: "Aurelia top-handle tote styled for an Accra afternoon — HerLuxBags Instagram",
    platform: "instagram" as const,
  },
  {
    src: "/images/product-shoe-noire.jpg",
    alt: "Noire architectural sandal unboxing — HerLuxBags TikTok",
    platform: "tiktok" as const,
  },
  {
    src: "/images/product-bag-seraphina.jpg",
    alt: "Seraphina box crossbody styling drop — HerLuxBags Instagram",
    platform: "instagram" as const,
  },
];
