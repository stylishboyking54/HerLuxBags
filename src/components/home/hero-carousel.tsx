"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";

export interface HeroSlide {
  src: string;
  alt: string;
  label: string;
  href: string;
}

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  const currentSlide = slides[activeSlide % slides.length] ?? slides[0];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="animate-fade-up-delayed relative order-1 lg:order-2 min-h-[300px] sm:min-h-[360px] lg:min-h-[460px] bg-muted overflow-hidden"
    >
      <div
        className="flex h-full min-h-[300px] sm:min-h-[360px] lg:min-h-[460px] transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${(activeSlide % slides.length) * 100}%)` }}
      >
        {slides.map((slide, idx) => (
          <div
            key={`${slide.src}-${idx}`}
            className="relative w-full h-full min-h-[300px] sm:min-h-[360px] lg:min-h-[460px] shrink-0"
          >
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

      {slides.length > 1 ? (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-background/85 backdrop-blur px-2.5 py-1.5">
          {slides.map((slide, idx) => (
            <button
              key={`${slide.src}-dot-${idx}`}
              type="button"
              aria-label={`Show slide ${idx + 1}`}
              onClick={() => setActiveSlide(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === activeSlide % slides.length ? "w-4 bg-foreground" : "w-1.5 bg-foreground/35"
              }`}
            />
          ))}
        </div>
      ) : null}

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
  );
}
