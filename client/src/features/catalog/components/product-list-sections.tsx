"use client";

import { ApiError } from "@/lib/api-client";
import {
  CatalogEmptyState,
  CatalogErrorState,
  ProductGridSkeleton,
  ProductShelfSkeleton,
} from "@/components/catalog/catalog-states";
import { ListingGrid, ListingShelf } from "@/components/marketplace/listing-shelf";
import {
  useFeaturedProducts,
  useProducts,
} from "@/features/catalog/hooks/use-catalog";
import type {
  FeaturedProductsQuery,
  ProductListQuery,
} from "@/types/catalog";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 404) {
      return "We couldn't find what you're looking for.";
    }

    if (error.statusCode === 429) {
      return "Too many requests. Please wait a moment and try again.";
    }

    return error.message;
  }

  return "We couldn't load products right now. Please try again.";
}

export function ProductListShelf({
  params,
  emptyTitle,
  emptyMessage,
}: {
  params: ProductListQuery;
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useProducts(params);

  if (isLoading) {
    return <ProductShelfSkeleton count={params.limit ?? 6} />;
  }

  if (isError) {
    return (
      <CatalogErrorState
        message={catalogErrorMessage(error)}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data?.items.length) {
    return (
      <CatalogEmptyState title={emptyTitle} message={emptyMessage} />
    );
  }

  return (
    <div aria-busy={isFetching}>
      <ListingShelf products={data.items} />
    </div>
  );
}

export function ProductListGrid({
  params,
  emptyTitle,
  emptyMessage,
}: {
  params: ProductListQuery;
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useProducts(params);

  if (isLoading) {
    return <ProductGridSkeleton count={params.limit ?? 8} />;
  }

  if (isError) {
    return (
      <CatalogErrorState
        message={catalogErrorMessage(error)}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data?.items.length) {
    return (
      <CatalogEmptyState title={emptyTitle} message={emptyMessage} />
    );
  }

  return (
    <div aria-busy={isFetching}>
      <ListingGrid products={data.items} />
    </div>
  );
}

export function FeaturedProductShelf({
  params = {},
  emptyTitle = "No featured products yet",
  emptyMessage = "Featured pieces from our designers will appear here.",
}: {
  params?: FeaturedProductsQuery;
  emptyTitle?: string;
  emptyMessage?: string;
}) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useFeaturedProducts(params);

  if (isLoading) {
    return <ProductShelfSkeleton count={params.limit ?? 6} />;
  }

  if (isError) {
    return (
      <CatalogErrorState
        message={catalogErrorMessage(error)}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data?.length) {
    return (
      <CatalogEmptyState title={emptyTitle} message={emptyMessage} />
    );
  }

  return (
    <div aria-busy={isFetching}>
      <ListingShelf products={data} />
    </div>
  );
}

export function CategoryProductGrid({
  categorySlug,
  limit = 8,
}: {
  categorySlug: string;
  limit?: number;
}) {
  return (
    <ProductListGrid
      params={{
        category: categorySlug,
        limit,
        page: 1,
        sortBy: "createdAt",
        sortOrder: "DESC",
      }}
      emptyTitle={`No ${categorySlug.replace(/-/g, " ")} listings yet`}
      emptyMessage="Designers are adding pieces to this category. Check back soon."
    />
  );
}

export function BrandProductGrid({
  brandSlug,
  limit = 12,
}: {
  brandSlug: string;
  limit?: number;
}) {
  return (
    <ProductListGrid
      params={{
        brand: brandSlug,
        limit,
        page: 1,
        sortBy: "createdAt",
        sortOrder: "DESC",
      }}
      emptyTitle="No products for this brand yet"
      emptyMessage="Products linked to this brand will appear here once published."
    />
  );
}
