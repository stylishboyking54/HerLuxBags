import Image from "next/image";
import { SITE_BRAND, SOCIAL_CHANNELS, SOCIAL_FEED_IMAGES } from "@/data/homepage";
import { Container } from "@/components/ui/container";
import { InstagramIcon, TikTokIcon, WhatsAppIcon } from "@/components/ui/icons";
import { Reveal } from "@/components/ui/reveal";
import type { SocialChannel } from "@/types/store";

function PlatformIcon({ id }: { id: SocialChannel["id"] }) {
  if (id === "instagram") return <InstagramIcon className="h-4 w-4" />;
  if (id === "tiktok") return <TikTokIcon className="h-4 w-4" />;
  return <WhatsAppIcon className="h-4 w-4" />;
}

/**
 * Social strip — matches reference design:
 * Left copy + CTAs | Right 3-column portrait image grid with platform badges.
 */
export function SocialShowcase() {
  return (
    <section
      id="social"
      aria-labelledby="social-heading"
      className="bg-card border-y border-border py-10 lg:py-14"
    >
      <Container>
        <Reveal>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 max-w-[1200px] mx-auto">

            {/* ── Left copy ── */}
            <div className="flex flex-col gap-3 max-w-[380px]">
              <span className="font-sans text-[11px] tracking-[0.28em] uppercase text-accent">
                As seen on socials
              </span>
              <h2
                id="social-heading"
                className="font-serif text-2xl lg:text-3xl text-foreground leading-tight"
              >
                Spotted on WhatsApp Status &amp; TikTok
              </h2>
              <p className="font-sans text-sm leading-relaxed text-muted-foreground">
                Daily drops, styling videos and honest reviews. Follow the community wearing HerLuxBags.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 mt-1">
                {/* Instagram */}
                <a
                  href={SOCIAL_CHANNELS.find((c) => c.id === "instagram")?.href ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-full px-5 py-2.5 font-sans text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <InstagramIcon className="h-4 w-4" />
                  Instagram
                </a>

                {/* TikTok */}
                <a
                  href={SOCIAL_CHANNELS.find((c) => c.id === "tiktok")?.href ?? "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border border-foreground text-foreground rounded-full px-5 py-2.5 font-sans text-xs sm:text-sm font-medium hover:bg-foreground hover:text-primary-foreground transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <TikTokIcon className="h-4 w-4" />
                  TikTok
                </a>

                {/* WhatsApp circle button */}
                <a
                  href={SOCIAL_CHANNELS.find((c) => c.id === "whatsapp")?.href ?? "#"}
                  aria-label="WhatsApp"
                  className="w-10 h-10 rounded-full bg-accent text-accent-foreground flex items-center justify-center hover:opacity-90 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                </a>
              </div>

              <p className="font-sans text-xs text-muted-foreground">
                {SITE_BRAND.whatsappNote}
              </p>
            </div>

            {/* ── Right: social feed grid ── */}
            <div className="grid grid-cols-3 gap-3 lg:gap-4 flex-1 max-w-[640px]">
              {SOCIAL_FEED_IMAGES.map((item) => (
                <div
                  key={item.src}
                  className="group relative rounded-lg overflow-hidden aspect-[3/4] bg-muted"
                >
                  <Image
                    src={item.src}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 640px) 33vw, 200px"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                  <span className="absolute bottom-3 left-3 w-8 h-8 rounded-full bg-background/90 backdrop-blur-xs flex items-center justify-center text-foreground transition-transform duration-300 group-hover:scale-105">
                    <PlatformIcon id={item.platform} />
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
