"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight, ShieldCheck } from "lucide-react";

import {
  CatalogEmptyState,
  CatalogErrorState,
} from "@/components/catalog/catalog-states";
import { ProductMedia } from "@/components/catalog/product-media";
import { buttonVariants } from "@/components/ui/button";
import { catalogRoutes } from "@/config/catalog-routes";
import { useBrands } from "@/features/catalog/hooks/use-catalog";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't load brands right now. Please try again.";
}

export function BrandsDirectory() {
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const { data, isLoading, isError, error, refetch, isFetching } = useBrands({
    page,
    limit: 24,
    sortBy: "name",
    sortOrder: "ASC",
  });

  if (isLoading) {
    return (
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <li
            key={index}
            className="h-40 animate-pulse rounded-xl border border-border bg-card"
          />
        ))}
      </ul>
    );
  }

  if (isError) {
    return (
      <CatalogErrorState
        message={catalogErrorMessage(error)}
        onRetry={() => refetch()}
        className="mt-10"
      />
    );
  }

  if (!data?.items.length) {
    return (
      <CatalogEmptyState
        title="No product brands yet"
        message="Fashion brands will appear here once they are published on the marketplace."
        className="mt-10"
      />
    );
  }

  return (
    <>
      <ul
        className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        aria-busy={isFetching}
      >
        {data.items.map((brand) => (
          <li key={brand.id}>
            <Link
              href={catalogRoutes.brandStore(brand.slug)}
              className="flex h-full gap-4 rounded-xl border border-border bg-card p-5 transition-all hover:border-brand-300 hover:shadow-brand"
            >
              {brand.logoUrl ? (
                <ProductMedia
                  productId={brand.id}
                  label={brand.name}
                  imageUrl={brand.logoUrl}
                  altText={brand.name}
                  className="size-14 shrink-0 rounded-full"
                />
              ) : (
                <span className="bg-brand-gradient grid size-14 shrink-0 place-items-center rounded-full font-display text-lg font-bold text-white">
                  {brand.name.charAt(0)}
                </span>
              )}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold">{brand.name}</h2>
                  {brand.isFeatured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-primary">
                      <ShieldCheck className="size-3" />
                      Featured
                    </span>
                  )}
                </div>
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                  {brand.description ?? brand.countryOfOrigin}
                </p>
                <p className="mt-3 text-xs text-muted-foreground">
                  {brand.productCount} product
                  {brand.productCount === 1 ? "" : "s"}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>

      {data.meta.totalPages > 1 && (
        <BrandPagination
          page={data.meta.page}
          totalPages={data.meta.totalPages}
          hasNextPage={data.meta.hasNextPage}
          hasPreviousPage={data.meta.hasPreviousPage}
        />
      )}
    </>
  );
}

function BrandPagination({
  page,
  totalPages,
  hasNextPage,
  hasPreviousPage,
}: {
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}) {
  return (
    <nav
      className="mt-8 flex items-center justify-between gap-4"
      aria-label="Brand directory pagination"
    >
      {hasPreviousPage ? (
        <Link
          href={`/brands?page=${page - 1}`}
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
          href={`/brands?page=${page + 1}`}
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

export function BrandsDirectoryHeaderActions() {
  return (
    <Link
      href={catalogRoutes.designers}
      className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold transition-colors hover:border-brand-300 hover:text-primary"
    >
      Browse designer storefronts
      <ArrowRight className="size-4" />
    </Link>
  );
}
