"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { HERO_CONTENT } from "@/data/homepage";
import { Container } from "@/components/ui/container";
import { ArrowRightIcon, WhatsAppIcon } from "@/components/ui/icons";

const HERO_SLIDES = [
  {
    src: HERO_CONTENT.imageSrc,
    alt: HERO_CONTENT.imageAlt,
    label: HERO_CONTENT.heroPieceLabel,
    href: HERO_CONTENT.heroPieceHref,
  },
  {
    src: "/images/product-bag-aurelia.jpg",
    alt: "Aurelia structured warm ivory leather top-handle tote bag",
    label: "Aurelia Top-Handle Tote — GH₵1,850",
    href: "/products/aurelia-top-handle-tote",
  },
  {
    src: "/images/product-bag-seraphina.jpg",
    alt: "Seraphina deep espresso leather box crossbody bag",
    label: "Seraphina Box Crossbody — GH₵1,650",
    href: "/products/seraphina-box-crossbody",
  },
  {
    src: "/images/product-shoe-celeste.jpg",
    alt: "Celeste warm ivory pointed-toe leather slingback heels",
    label: "Celeste Pointed Slingback — GH₵1,280",
    href: "/products/celeste-pointed-slingback",
  },
  {
    src: "/images/product-bag-lumiere.jpg",
    alt: "Lumière champagne crescent leather shoulder bag",
    label: "Lumière Crescent Shoulder — GH₵1,550",
    href: "/products/lumiere-crescent-shoulder",
  },
] as const;

/**
 * Hero section matching @screens/home.jsx:
 * Contained split card (copy left, auto-scrolling editorial carousel right) + delivery/authenticity strip below.
 */
export function HeroSection() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [paused]);

  const currentSlide = HERO_SLIDES[activeSlide] ?? HERO_SLIDES[0];
  return (
    <section
      aria-labelledby="hero-heading"
      className="bg-background pt-5 lg:pt-8 pb-8"
    >
      <Container>
        <div className="grid lg:grid-cols-2 gap-0 bg-card rounded-xl overflow-hidden border border-border">
          {/* Copy Column */}
          <div className="animate-fade-up flex flex-col justify-center px-6 sm:px-8 lg:px-12 py-8 sm:py-10 lg:py-12 gap-4 order-2 lg:order-1">
            <span className="font-sans text-[11px] tracking-[0.28em] uppercase text-accent">
              {HERO_CONTENT.eyebrow}
            </span>

            <h1
              id="hero-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.65rem] leading-[1.08] text-foreground"
            >
              {HERO_CONTENT.headline}
            </h1>

            <p className="font-sans text-sm sm:text-base leading-relaxed text-muted-foreground max-w-[400px]">
              {HERO_CONTENT.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-1">
              <Link
                href={HERO_CONTENT.primaryCta.href}
                className="bg-primary text-primary-foreground rounded-full px-6 py-3 font-sans text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {HERO_CONTENT.primaryCta.label}
              </Link>

              <a
                href={HERO_CONTENT.secondaryCta.href}
                className="border border-foreground rounded-full px-6 py-3 font-sans text-xs sm:text-sm font-medium text-foreground flex items-center gap-2 hover:bg-foreground hover:text-primary-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>{HERO_CONTENT.secondaryCta.label}</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-border mt-1">
              {HERO_CONTENT.stats.map((stat) => (
                <div key={stat.label}>
                  <p className="font-serif text-xl text-foreground">{stat.value}</p>
                  <p className="font-sans text-[11px] tracking-[0.16em] uppercase text-muted-foreground mt-0.5">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Image Carousel Column */}
          <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="animate-fade-up-delayed relative order-1 lg:order-2 min-h-[300px] sm:min-h-[360px] lg:min-h-[460px] bg-muted overflow-hidden"
          >
            <div
              className="flex h-full min-h-[300px] sm:min-h-[360px] lg:min-h-[460px] transition-transform duration-700 ease-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {HERO_SLIDES.map((slide, idx) => (
                <div key={slide.src} className="relative w-full h-full min-h-[300px] sm:min-h-[360px] lg:min-h-[460px] shrink-0">
                  <Image
                    src={slide.src}
                    alt={slide.alt}
                    fill
                    priority={idx === 0}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>

            {/* Slide dots */}
            <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-background/85 backdrop-blur px-2.5 py-1.5">
              {HERO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.src}
                  type="button"
                  aria-label={`Show slide ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeSlide ? "w-4 bg-foreground" : "w-1.5 bg-foreground/35"
                  }`}
                />
              ))}
            </div>

            <div className="absolute bottom-4 left-4 right-4 bg-background/92 backdrop-blur rounded-lg px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-sans text-[10px] tracking-[0.2em] uppercase text-accent">
                  Hero piece
                </p>
                <p className="font-serif text-base text-foreground mt-0.5 truncate">
                  {currentSlide.label}
                </p>
              </div>
              <Link
                href={currentSlide.href}
                aria-label="View hero piece details"
                className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Delivery & Authenticity Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-4 px-1">
          <div className="flex items-center gap-2 font-sans text-sm text-muted-foreground">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            >
              <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2m10 0H9m10 0h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
              <circle cx="17" cy="18" r="2" />
              <circle cx="7" cy="18" r="2" />
            </svg>
            <span>Accra same-day • Nationwide 48hrs</span>
          </div>

          <div className="hidden md:flex items-center gap-2 font-sans text-sm text-muted-foreground">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 shrink-0"
              aria-hidden="true"
            >
              <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>Authenticity checked • Digital receipt included</span>
          </div>
        </div>
      </Container>
    </section>
  );
}
