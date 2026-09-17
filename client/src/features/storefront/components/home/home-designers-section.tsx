import { FeaturedDesignersRail } from "@/features/catalog/components/featured-designers-rail";
import { SectionHeader } from "@/components/marketplace/section-header";
import { HOME_DESIGNERS_QUERY } from "@/features/storefront/lib/home-catalog-queries";

export function HomeDesignersSection() {
  return (
    <section aria-labelledby="brands-heading" className="min-w-0">
      <SectionHeader
        id="brands-heading"
        title="Featured storefronts"
        subtitle="Top-rated designers holding space on the marketplace"
        href="/designers"
      />
      <FeaturedDesignersRail params={HOME_DESIGNERS_QUERY} />
    </section>
  );
}
