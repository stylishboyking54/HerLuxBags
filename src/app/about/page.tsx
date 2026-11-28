import type { Metadata } from "next";
import { BrandStory } from "@/components/home/brand-story";
import { SocialShowcase } from "@/components/home/social-showcase";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

export const metadata: Metadata = {
  title: "Our Story — HerLuxBags",
  description:
    "Luxury that started on WhatsApp Status. Discover the HerLuxBags story, our East Legon, Accra boutique, and our authenticity promise.",
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <BrandStory />
        <SocialShowcase />
      </main>
      <Footer />
    </div>
  );
}
