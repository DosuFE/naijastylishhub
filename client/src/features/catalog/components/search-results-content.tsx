"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

import {
  CatalogEmptyState,
  CatalogErrorState,
  ProductGridSkeleton,
} from "@/components/catalog/catalog-states";
import { ListingGrid } from "@/components/marketplace/listing-shelf";
import { buttonVariants } from "@/components/ui/button";
import {
  CatalogFilters,
  catalogFiltersAreDefault,
} from "@/features/catalog/components/catalog-filters";
import { useProducts } from "@/features/catalog/hooks/use-catalog";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  buildCatalogSearchUrl,
  catalogSearchParamsToProductQuery,
  hasActiveCatalogFilters,
  parseCatalogSearchParams,
} from "@/schemas/catalog-search.schema";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't load search results. Please try again.";
}

export function SearchResultsContent() {
  const searchParams = useSearchParams();
  const params = parseCatalogSearchParams(searchParams);
  const productQuery = catalogSearchParamsToProductQuery(params);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useProducts(productQuery);

  const heading = params.q
    ? `Results for “${params.q}”`
    : hasActiveCatalogFilters(params)
      ? "Filtered products"
      : "Browse products";

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <header className="max-w-3xl">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">{heading}</h1>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Search and filter the public catalog. Filters are stored in the URL so
          you can share or bookmark a result set.
        </p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[18rem_1fr]">
        <CatalogFilters
          key={searchParams.toString()}
          params={params}
        />

        <section aria-labelledby="search-results-heading" aria-busy={isFetching}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="search-results-heading" className="text-lg font-semibold">
              {isLoading
                ? "Loading products…"
                : `${data?.meta.totalItems ?? 0} result${data?.meta.totalItems === 1 ? "" : "s"}`}
            </h2>
          </div>

          {isLoading ? (
            <ProductGridSkeleton count={params.limit ?? 24} />
          ) : isError ? (
            <CatalogErrorState
              message={catalogErrorMessage(error)}
              onRetry={() => refetch()}
            />
          ) : !data?.items.length ? (
            <CatalogEmptyState
              title={
                catalogFiltersAreDefault(params)
                  ? "Start searching"
                  : "No products match these filters"
              }
              message={
                catalogFiltersAreDefault(params)
                  ? "Enter a keyword or choose a filter to explore the catalog."
                  : "Try clearing filters or broadening your search terms."
              }
            />
          ) : (
            <>
              <ListingGrid products={data.items} />

              {data.meta.totalPages > 1 && (
                <SearchPagination
                  page={data.meta.page}
                  totalPages={data.meta.totalPages}
                  hasNextPage={data.meta.hasNextPage}
                  hasPreviousPage={data.meta.hasPreviousPage}
                  params={params}
                />
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function SearchPagination({
  page,
  totalPages,
  hasNextPage,
  hasPreviousPage,
  params,
}: {
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  params: ReturnType<typeof parseCatalogSearchParams>;
}) {
  return (
    <nav
      className="mt-8 flex items-center justify-between gap-4"
      aria-label="Search results pagination"
    >
      {hasPreviousPage ? (
        <Link
          href={buildCatalogSearchUrl({ ...params, page: page - 1 })}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          <ChevronLeft className="size-4" />
          Previous
        </Link>
      ) : (
        <span
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "pointer-events-none opacity-50",
          )}
          aria-disabled
        >
          <ChevronLeft className="size-4" />
          Previous
        </span>
      )}

      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>

      {hasNextPage ? (
        <Link
          href={buildCatalogSearchUrl({ ...params, page: page + 1 })}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          Next
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "pointer-events-none opacity-50",
          )}
          aria-disabled
        >
          Next
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
