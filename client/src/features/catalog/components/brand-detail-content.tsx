"use client";

import Link from "next/link";

import { CatalogErrorState } from "@/components/catalog/catalog-states";
import { ProductMedia } from "@/components/catalog/product-media";
import { SectionHeader } from "@/components/marketplace/section-header";
import { BrandProductGrid } from "@/features/catalog/components/product-list-sections";
import { useBrand } from "@/features/catalog/hooks/use-catalog";
import { ApiError } from "@/lib/api-client";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 404) {
      return "This brand could not be found.";
    }

    return error.message;
  }

  return "We couldn't load this brand. Please try again.";
}

export function BrandDetailContent({ slug }: { slug: string }) {
  const { data: brand, isLoading, isError, error, refetch } = useBrand(slug);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (isError || !brand) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <CatalogErrorState
          message={catalogErrorMessage(error ?? new Error("Not found"))}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <Link href="/brands" className="hover:text-primary hover:underline">
          Brands
        </Link>
        <span aria-hidden> / </span>
        <span className="font-medium text-foreground">{brand.name}</span>
      </nav>

      <header className="mt-6 grid gap-6 rounded-2xl border border-border bg-card p-6 sm:p-8 lg:grid-cols-[auto_1fr]">
        {brand.logoUrl ? (
          <ProductMedia
            productId={brand.id}
            label={brand.name}
            imageUrl={brand.logoUrl}
            altText={brand.name}
            className="size-24 rounded-full"
          />
        ) : (
          <span className="bg-brand-gradient grid size-24 place-items-center rounded-full font-display text-3xl font-bold text-white">
            {brand.name.charAt(0)}
          </span>
        )}

        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {brand.name}
          </h1>
          {brand.description && (
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {brand.description}
            </p>
          )}
          <dl className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
            <div>
              <dt className="font-medium text-foreground">Country of origin</dt>
              <dd>{brand.countryOfOrigin}</dd>
            </div>
            <div>
              <dt className="font-medium text-foreground">Products listed</dt>
              <dd>{brand.productCount}</dd>
            </div>
            {brand.websiteUrl && (
              <div className="sm:col-span-2">
                <dt className="font-medium text-foreground">Website</dt>
                <dd>
                  <a
                    href={brand.websiteUrl}
                    className="text-primary hover:underline"
                    rel="noreferrer noopener"
                    target="_blank"
                  >
                    {brand.websiteUrl}
                  </a>
                </dd>
              </div>
            )}
          </dl>
        </div>
      </header>

      {brand.bannerUrl && (
        <ProductMedia
          productId={`${brand.id}-banner`}
          label={brand.name}
          imageUrl={brand.bannerUrl}
          altText={`${brand.name} banner`}
          className="mt-6 aspect-[3/1] w-full rounded-2xl"
        />
      )}

      <section className="mt-12" aria-labelledby="brand-products-heading">
        <SectionHeader
          id="brand-products-heading"
          title={`Shop ${brand.name}`}
          subtitle="Products associated with this brand"
        />
        <BrandProductGrid brandSlug={brand.slug} limit={12} />
      </section>
    </div>
  );
}
