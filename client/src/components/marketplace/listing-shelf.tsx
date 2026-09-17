import { ListingCard } from "@/components/marketplace/listing-card";
import type { ProductCard } from "@/types/catalog";

/**
 * Horizontally scrolling row of listings.
 *
 * Uses scroll snapping rather than a JS carousel so the row works without
 * hydration and stays keyboard- and touch-native.
 */
export function ListingShelf({ products }: { products: ProductCard[] }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4 pb-2 [scrollbar-width:thin] sm:-mx-6 sm:px-6">
      <ul className="flex snap-x snap-mandatory gap-4">
        {products.map((product, index) => (
          <li
            key={product.id}
            className="w-[15rem] shrink-0 snap-start sm:w-[16rem]"
          >
            <ListingCard
              product={product}
              className="h-full"
              priorityImage={index === 0}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ListingGrid({ products }: { products: ProductCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product, index) => (
        <li key={product.id}>
          <ListingCard
            product={product}
            className="h-full"
            priorityImage={index < 2}
          />
        </li>
      ))}
    </ul>
  );
}
