import { PromoHero } from "@/components/marketplace/promo-hero";

export function HomeHeroSection() {
  return (
    <section aria-labelledby="home-hero-heading" className="min-w-0">
      <h2 id="home-hero-heading" className="sr-only">
        Discover Nigerian fashion
      </h2>
      <PromoHero />
    </section>
  );
}
