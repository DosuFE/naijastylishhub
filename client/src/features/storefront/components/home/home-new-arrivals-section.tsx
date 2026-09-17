import { SectionHeader } from "@/components/marketplace/section-header";
import { catalogRoutes } from "@/config/catalog-routes";
import { ProductListShelf } from "@/features/catalog/components/product-list-sections";
import { HOME_NEW_ARRIVALS_QUERY } from "@/features/storefront/lib/home-catalog-queries";

export const HOME_NEW_ARRIVALS_SEE_ALL_HREF = catalogRoutes.search({
  sortBy: "createdAt",
  sortOrder: "DESC",
});

export function HomeNewArrivalsSection() {
  return (
    <section aria-labelledby="new-heading" className="min-w-0">
      <SectionHeader
        id="new-heading"
        title="New from our designers"
        subtitle="Fresh pieces from brands with space on the marketplace"
        href={HOME_NEW_ARRIVALS_SEE_ALL_HREF}
      />
      <ProductListShelf
        params={HOME_NEW_ARRIVALS_QUERY}
        emptyTitle="No new arrivals yet"
        emptyMessage="Designers will list fresh pieces here as they publish."
      />
    </section>
  );
}
