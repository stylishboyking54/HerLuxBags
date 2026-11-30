import { BrandStory } from "@/components/home/brand-story";
import { CategorySection } from "@/components/home/category-section";
import { FeaturedProducts } from "@/components/home/featured-products";
import { HeroSection } from "@/components/home/hero-section";
import { NewArrivals } from "@/components/home/new-arrivals";
import { SocialShowcase } from "@/components/home/social-showcase";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main id="main-content" className="flex-1">
        <HeroSection />
        <CategorySection />
        <FeaturedProducts />
        <NewArrivals />
        <BrandStory />
        <SocialShowcase />
      </main>
      <Footer />
    </div>
  );
}
