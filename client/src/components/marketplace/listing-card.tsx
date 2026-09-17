import Link from "next/link";
import { Clock, Heart, Star } from "lucide-react";

import { ProductMedia } from "@/components/catalog/product-media";
import { catalogRoutes } from "@/config/catalog-routes";
import { fulfilmentLabels, parseRatingAverage } from "@/lib/catalog-display";
import { calculateDiscountPercent, cn, formatNaira } from "@/lib/utils";
import type { ProductCard } from "@/types/catalog";

export function ListingCard({
  product,
  className,
  priorityImage = false,
}: {
  product: ProductCard;
  className?: string;
  priorityImage?: boolean;
}) {
  const discount = calculateDiscountPercent(
    product.basePrice,
    product.discountPrice,
  );

  const storefrontName =
    product.designer?.storeName ?? product.brand?.name ?? null;
  const storefrontHref = product.designer
    ? catalogRoutes.designer(product.designer.slug)
    : product.brand
      ? catalogRoutes.brandStore(product.brand.slug)
      : null;
  const storefrontState =
    product.designer?.state ?? product.locationState ?? null;
  const isBespoke = product.fulfilmentType !== "ready_to_wear";
  const categoryLabel = product.category.name;

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-brand-300 hover:shadow-brand",
        className,
      )}
    >
      <div className="relative">
        <ProductMedia
          productId={product.id}
          label={categoryLabel}
          imageUrl={product.primaryImage?.url}
          altText={product.primaryImage?.altText}
          className="aspect-square w-full"
          priority={priorityImage}
        />

        {discount !== null && (
          <span className="absolute top-2 left-2 rounded-md bg-highlight px-2 py-0.5 text-xs font-bold text-white shadow-sm">
            -{discount}%
          </span>
        )}

        <button
          type="button"
          aria-label={`Save ${product.name} to wishlist`}
          className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-card/90 text-muted-foreground shadow-sm transition-colors hover:text-highlight"
        >
          <Heart className="size-4" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-[11px] font-medium text-muted-foreground">
          {categoryLabel}
        </p>

        <h3 className="text-sm leading-snug font-medium">
          <Link
            href={catalogRoutes.product(product.slug)}
            className="after:absolute after:inset-0 hover:text-primary"
          >
            <span className="line-clamp-2">{product.name}</span>
          </Link>
        </h3>

        <div className="mt-auto pt-1.5">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-bold">
              {formatNaira(product.effectivePrice)}
            </span>
            {product.discountPrice !== null && (
              <span className="text-xs text-muted-foreground line-through">
                {formatNaira(product.basePrice)}
              </span>
            )}
          </div>

          <p className="mt-1 text-xs">
            {product.deliveryFee === 0 ? (
              <span className="font-medium text-success">Free delivery</span>
            ) : (
              <span className="text-muted-foreground">
                +{formatNaira(product.deliveryFee)} delivery
              </span>
            )}
          </p>

          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            {isBespoke && <Clock className="size-3" />}
            {fulfilmentLabels[product.fulfilmentType]}
          </p>

          {storefrontName && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border pt-2 text-[11px] text-muted-foreground">
              {storefrontHref ? (
                <Link
                  href={storefrontHref}
                  className="relative z-10 truncate font-medium text-foreground hover:text-primary hover:underline"
                >
                  {storefrontName}
                </Link>
              ) : (
                <span className="truncate font-medium text-foreground">
                  {storefrontName}
                </span>
              )}
              <span className="inline-flex items-center gap-0.5">
                <Star className="size-3 fill-current text-highlight" />
                {parseRatingAverage(product.ratingAverage).toFixed(1)}
              </span>
              {storefrontState && (
                <>
                  <span aria-hidden>·</span>
                  <span>{storefrontState}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
