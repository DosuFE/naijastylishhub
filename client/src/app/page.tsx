import { dehydrate, HydrationBoundary } from "@tanstack/react-query";

import { HomeCategorySection } from "@/features/storefront/components/home/home-category-section";
import { HomeDesignersSection } from "@/features/storefront/components/home/home-designers-section";
import { HomeFeaturedProductsSection } from "@/features/storefront/components/home/home-featured-products-section";
import { HomeHeroSection } from "@/features/storefront/components/home/home-hero-section";
import { HomeMeaningSection } from "@/features/storefront/components/home/home-meaning-section";
import { HomeNewArrivalsSection } from "@/features/storefront/components/home/home-new-arrivals-section";
import { HomePageShell } from "@/features/storefront/components/home/home-page-shell";
import { HomeSellerSection } from "@/features/storefront/components/home/home-seller-section";
import { HomeTrendingSection } from "@/features/storefront/components/home/home-trending-section";
import { HomeTrustSection } from "@/features/storefront/components/home/home-trust-section";
import { homeMetadata } from "@/features/storefront/lib/home-metadata";
import { JsonLd } from "@/components/seo/json-ld";
import { prefetchHomePageCatalog } from "@/lib/catalog-prefetch";
import { buildGlobalStructuredData } from "@/lib/seo/structured-data";
import { getQueryClient } from "@/lib/query-client";

export const metadata = homeMetadata;

export default async function HomePage() {
  const queryClient = getQueryClient();

  await prefetchHomePageCatalog(queryClient);

  return (
    <>
      <JsonLd data={buildGlobalStructuredData()} />
      <HydrationBoundary state={dehydrate(queryClient)}>
      <HomePageShell>
        <HomeHeroSection />
        <HomeCategorySection />
        <HomeNewArrivalsSection />
        <HomeFeaturedProductsSection />
        <HomeMeaningSection />
        <HomeTrendingSection />
        <HomeDesignersSection />
        <HomeSellerSection />
        <HomeTrustSection />
      </HomePageShell>
    </HydrationBoundary>
    </>
  );
}
