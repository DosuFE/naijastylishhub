import { SectionHeader } from "@/components/marketplace/section-header";
import { FeaturedProductShelf } from "@/features/catalog/components/product-list-sections";
import { HOME_FEATURED_PRODUCTS_QUERY } from "@/features/storefront/lib/home-catalog-queries";

export function HomeFeaturedProductsSection() {
  return (
    <section aria-labelledby="featured-products-heading" className="min-w-0">
      <SectionHeader
        id="featured-products-heading"
        title="Featured pieces"
        subtitle="Hand-picked listings from across the marketplace"
        href="/search"
        linkLabel="Browse all"
      />
      <FeaturedProductShelf params={HOME_FEATURED_PRODUCTS_QUERY} />
    </section>
  );
}
