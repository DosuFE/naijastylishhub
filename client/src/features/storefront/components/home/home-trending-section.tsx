import { ProductListGrid } from "@/features/catalog/components/product-list-sections";
import { SectionHeader } from "@/components/marketplace/section-header";
import { HOME_TRENDING_QUERY } from "@/features/storefront/lib/home-catalog-queries";

export function HomeTrendingSection() {
  return (
    <section aria-labelledby="trending-heading" className="min-w-0">
      <SectionHeader
        id="trending-heading"
        title="Trending in Nigeria"
        subtitle="Ready-to-wear, made-to-order and bespoke commissions"
        href="/search"
        linkLabel="See more"
      />
      <ProductListGrid
        params={HOME_TRENDING_QUERY}
        emptyTitle="Nothing trending yet"
        emptyMessage="Popular pieces will appear here as shoppers discover them."
      />
    </section>
  );
}
