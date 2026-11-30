import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Container } from "@/components/ui/container";
import { SOCIAL_CHANNELS } from "@/data/homepage";
import { WhatsAppIcon, TikTokIcon, InstagramIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Contact — HerLuxBags",
  description: "Reach us on WhatsApp, TikTok, or Instagram for inquiries, styling help, and updates.",
};

const ICON_MAP: Record<string, typeof WhatsAppIcon> = {
  whatsapp: WhatsAppIcon,
  tiktok: TikTokIcon,
  instagram: InstagramIcon,
};

// Brand colors for each social platform
const ICON_COLOR: Record<string, string> = {
  whatsapp: "#25D366",
  tiktok: "#010101",
  instagram: "#E1306C",
}

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <Container className="py-12 space-y-8">
          <h1 className="font-serif text-3xl lg:text-4xl text-foreground">Get in touch</h1>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SOCIAL_CHANNELS.map((channel) => {
              const Icon = ICON_MAP[channel.id] ?? WhatsAppIcon;
              return (
                <li key={channel.id} className="flex flex-col items-center text-center">
                  <a
                    href={channel.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col items-center space-y-2"
                  >
                    <Icon className="h-10 w-10" style={{ color: ICON_COLOR[channel.id] }} />
                    <span className="font-sans text-lg font-medium text-foreground">
                      {channel.name}
                    </span>
                    <span className="font-sans text-sm text-muted-foreground">
                      {channel.handle}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
