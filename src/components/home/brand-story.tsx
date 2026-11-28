import Image from "next/image";
import Link from "next/link";
import { BRAND_STORY } from "@/data/homepage";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";

function PillarIcon({ icon }: { icon: string }) {
  if (icon === "eye") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-[19px] w-[19px]" aria-hidden="true">
        <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    );
  }
  if (icon === "receipt") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-[19px] w-[19px]" aria-hidden="true">
        <path d="M12 17V7m4 1h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8" />
        <path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="h-[19px] w-[19px]" aria-hidden="true">
      <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.3 1.5 4 3 5.5l-5.535 5.362a2 2 0 0 1-2.879.052 2.12 2.12 0 0 1 .004-3 2.124 2.124 0 1 0-3-3 2.124 2.124 0 0 0-3.004 0 2 2 0 0 0 0 2.828l2.823 2.762" />
    </svg>
  );
}

/**
 * Brand story section — Our Story headline, 3-pillar cards,
 * and espresso boutique CTA block matching the reference design.
 */
export function BrandStory() {
  return (
    <section id="brand-story" aria-labelledby="brand-story-heading" className="bg-background">

      {/* ── Story copy + image ── */}
      <div className="py-12 lg:py-16">
        <Container>
          <div className="text-center flex flex-col items-center gap-4 max-w-[680px] mx-auto">
            <span className="font-sans text-[11px] tracking-[0.28em] uppercase text-accent">
              {BRAND_STORY.eyebrow}
            </span>
            <h2
              id="brand-story-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.08] text-foreground"
            >
              {BRAND_STORY.headline}
            </h2>
            <p className="font-sans text-sm sm:text-base text-muted-foreground max-w-[560px] leading-relaxed">
              {BRAND_STORY.paragraphs[0]}
            </p>
          </div>

          {/* Large editorial image */}
          <Reveal className="mt-8 max-w-[1120px] mx-auto">
            <div className="rounded-xl overflow-hidden relative h-[260px] sm:h-[340px] lg:h-[380px] bg-muted">
              <Image
                src={BRAND_STORY.imageSrc}
                alt={BRAND_STORY.imageAlt}
                fill
                sizes="(max-width: 1120px) 100vw, 1120px"
                className="object-cover"
              />
              {/* Play/video overlay badge */}
              <a
                href="https://www.tiktok.com"
                target="_blank"
                rel="noopener noreferrer"
                className="group absolute bottom-4 left-4 sm:bottom-5 sm:left-5 bg-background/95 backdrop-blur rounded-lg px-4 py-3 flex items-center gap-3 transition-transform duration-300 hover:scale-[1.02]"
              >
                <span className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 ml-0.5" aria-hidden="true">
                    <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z" />
                  </svg>
                </span>
                <div>
                  <p className="font-sans text-xs sm:text-sm font-medium text-foreground">Watch: How we source in 60 seconds</p>
                  <p className="font-sans text-[11px] text-muted-foreground mt-0.5">TikTok · 212k views</p>
                </div>
              </a>
            </div>

            {/* ── 3-pillar cards ── */}
            <div className="grid lg:grid-cols-3 gap-4 mt-5">
              {BRAND_STORY.pillars.map((pillar, index) => (
                <Reveal key={pillar.label} delayMs={index * 90}>
                  <div className="h-full bg-card border border-border rounded-lg p-6 flex flex-col gap-2.5 transition-shadow duration-300 hover:shadow-sm">
                    <span className="w-10 h-10 rounded-full bg-blush flex items-center justify-center text-foreground">
                      <PillarIcon icon={pillar.icon} />
                    </span>
                    <h3 className="font-serif text-xl text-foreground">{pillar.label}</h3>
                    <p className="font-sans text-sm text-muted-foreground leading-relaxed">{pillar.detail}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            {/* ── Boutique CTA block (espresso) ── */}
            <Reveal delayMs={120}>
              <div className="bg-espresso text-primary-foreground rounded-xl mt-5 px-6 lg:px-10 py-8 lg:py-12 grid lg:grid-cols-2 gap-8 items-center">
                <div className="flex flex-col gap-3">
                  <span className="font-sans text-[11px] tracking-[0.28em] uppercase text-gold-soft">
                    {BRAND_STORY.boutique.eyebrow}
                  </span>
                  <h3 className="font-serif text-2xl lg:text-3xl text-white leading-tight">
                    {BRAND_STORY.boutique.headline}
                  </h3>
                  <p className="font-sans text-sm sm:text-base opacity-75 leading-relaxed">
                    {BRAND_STORY.boutique.body}
                  </p>
                  <div className="flex flex-wrap gap-3 mt-1">
                    <a
                      href="https://maps.google.com/?q=East+Legon,+Accra,+Ghana"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-background text-foreground rounded-full px-6 py-2.5 font-sans text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity"
                    >
                      Get directions
                    </a>
                    <Link
                      href="/#social"
                      className="border border-primary-foreground/30 text-primary-foreground rounded-full px-6 py-2.5 font-sans text-xs sm:text-sm font-medium flex items-center gap-2 hover:border-primary-foreground/60 transition-colors"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
                        <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092a10 10 0 1 0-4.777-4.719" />
                      </svg>
                      WhatsApp us
                    </Link>
                  </div>
                </div>

                <div className="rounded-lg overflow-hidden aspect-[4/3] max-h-[280px] bg-primary-foreground/10">
                  <Image
                    src={BRAND_STORY.boutique.imageSrc}
                    alt={BRAND_STORY.boutique.imageAlt}
                    width={640}
                    height={480}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </Reveal>
          </Reveal>
        </Container>
      </div>
    </section>
  );
}
