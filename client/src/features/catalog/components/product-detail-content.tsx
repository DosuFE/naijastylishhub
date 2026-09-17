"use client";

import Link from "next/link";
import { Clock, MapPin, Star } from "lucide-react";

import {
  CatalogEmptyState,
  CatalogErrorState,
} from "@/components/catalog/catalog-states";
import { ProductMedia } from "@/components/catalog/product-media";
import { AddToCartPanel } from "@/features/cart/components/add-to-cart-panel";
import { catalogRoutes } from "@/config/catalog-routes";
import { useProduct } from "@/features/catalog/hooks/use-catalog";
import { ApiError } from "@/lib/api-client";
import {
  fulfilmentLabels,
  parseRatingAverage,
} from "@/lib/catalog-display";
import { calculateDiscountPercent, cn, formatNaira } from "@/lib/utils";
import type { ProductDetailVariant } from "@/types/catalog";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 404) {
      return "This product could not be found.";
    }

    return error.message;
  }

  return "We couldn't load this product. Please try again.";
}

export function ProductDetailContent({ slug }: { slug: string }) {
  const { data: product, isLoading, isError, error, refetch } = useProduct(slug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-2xl bg-muted" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-6 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-32 animate-pulse rounded bg-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <CatalogErrorState
          message={catalogErrorMessage(error ?? new Error("Not found"))}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const discount = calculateDiscountPercent(
    product.basePrice,
    product.discountPrice,
  );
  const storefront = product.designer ?? product.brand;
  const primaryImage =
    product.images.find((image) => image.isPrimary) ?? product.images[0] ?? null;
  const activeVariants = product.variants.filter((variant) => variant.isActive);

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <Link href="/" className="hover:text-primary hover:underline">
          Home
        </Link>
        <span aria-hidden> / </span>
        <Link
          href={catalogRoutes.category(product.category.slug)}
          className="hover:text-primary hover:underline"
        >
          {product.category.name}
        </Link>
        <span aria-hidden> / </span>
        <span className="font-medium text-foreground">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="space-y-4">
          <ProductMedia
            productId={product.id}
            label={product.category.name}
            imageUrl={primaryImage?.url}
            altText={primaryImage?.altText}
            className="aspect-square w-full rounded-2xl"
            priority
          />

          {product.images.length > 1 && (
            <ul className="grid grid-cols-4 gap-3 sm:grid-cols-5">
              {product.images.map((image) => (
                <li key={image.id}>
                  <ProductMedia
                    productId={image.id}
                    label={product.name}
                    imageUrl={image.url}
                    altText={image.altText}
                    className="aspect-square w-full rounded-lg"
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="text-sm font-medium text-muted-foreground">
            {product.category.name}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="font-display text-3xl font-bold">
              {formatNaira(product.effectivePrice)}
            </span>
            {product.discountPrice !== null && (
              <span className="text-lg text-muted-foreground line-through">
                {formatNaira(product.basePrice)}
              </span>
            )}
            {discount !== null && (
              <span className="rounded-md bg-highlight px-2 py-0.5 text-sm font-bold text-white">
                -{discount}%
              </span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Star className="size-4 fill-current text-highlight" />
              {parseRatingAverage(product.ratingAverage).toFixed(1)} (
              {product.ratingCount})
            </span>
            <span>{product.soldCount} sold</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-4" />
              {fulfilmentLabels[product.fulfilmentType]}
            </span>
            {product.locationState && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" />
                {product.locationState}
              </span>
            )}
          </div>

          {product.shortDescription && (
            <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
              {product.shortDescription}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            {product.availableSizes.map((size) => (
              <span
                key={size}
                className="rounded-md border border-border px-3 py-1.5 text-sm"
              >
                {size}
              </span>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {product.availableColors.map((color) => (
              <span
                key={color}
                className="rounded-full bg-secondary px-3 py-1 text-xs font-medium"
              >
                {color}
              </span>
            ))}
          </div>

          <AddToCartPanel product={product} />

          {storefront && (
            <p className="mt-4 text-sm text-muted-foreground">
              Sold by{" "}
              {product.designer ? (
                <Link
                  href={catalogRoutes.designer(product.designer.slug)}
                  className="font-medium text-primary hover:underline"
                >
                  {product.designer.storeName}
                </Link>
              ) : product.brand ? (
                <Link
                  href={catalogRoutes.brandStore(product.brand.slug)}
                  className="font-medium text-primary hover:underline"
                >
                  {product.brand.name}
                </Link>
              ) : null}
            </p>
          )}
        </div>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="description-heading">
          <h2 id="description-heading" className="text-xl font-bold">
            Description
          </h2>
          {product.description ? (
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          ) : (
            <CatalogEmptyState
              title="No description yet"
              message="The designer hasn't added a full description for this piece."
              className="mt-4"
            />
          )}

          {product.material && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold">Material</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {product.material}
              </p>
            </div>
          )}

          {product.careInstructions && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold">Care instructions</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {product.careInstructions}
              </p>
            </div>
          )}
        </section>

        <aside className="space-y-6">
          <InfoPanel product={product} />
          <VariantPanel variants={activeVariants} />
        </aside>
      </div>
    </div>
  );
}

function InfoPanel({
  product,
}: {
  product: {
    isCustomizable: boolean;
    requiresMeasurements: boolean;
    productionDays: number;
    availableStock: number;
    tags: string[];
  };
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold">Details</h2>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Stock</dt>
          <dd>{product.availableStock} available</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Production</dt>
          <dd>{product.productionDays} days</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Customizable</dt>
          <dd>{product.isCustomizable ? "Yes" : "No"}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted-foreground">Measurements required</dt>
          <dd>{product.requiresMeasurements ? "Yes" : "No"}</dd>
        </div>
      </dl>

      {product.tags.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {product.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-full bg-secondary px-2.5 py-1 text-xs font-medium"
            >
              {tag}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function VariantPanel({ variants }: { variants: ProductDetailVariant[] }) {
  if (variants.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold">Variants</h2>
      <ul className="mt-3 space-y-2">
        {variants.map((variant) => (
          <li
            key={variant.id}
            className={cn(
              "flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-sm",
              variant.availableStock <= 0 && "opacity-60",
            )}
          >
            <div>
              <p className="font-medium">
                {variant.size} · {variant.color}
              </p>
              {variant.price !== null && (
                <p className="text-xs text-muted-foreground">
                  {formatNaira(variant.price)}
                </p>
              )}
            </div>
            <span className="text-xs text-muted-foreground">
              {variant.availableStock > 0
                ? `${variant.availableStock} left`
                : "Out of stock"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
