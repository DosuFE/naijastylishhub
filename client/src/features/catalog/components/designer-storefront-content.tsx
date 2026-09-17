"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";

import {
  CatalogEmptyState,
  CatalogErrorState,
  ProductGridSkeleton,
} from "@/components/catalog/catalog-states";
import { ListingGrid } from "@/components/marketplace/listing-shelf";
import { SectionHeader } from "@/components/marketplace/section-header";
import { buttonVariants } from "@/components/ui/button";
import { useDesigner } from "@/features/catalog/hooks/use-catalog";
import { catalogRoutes } from "@/config/catalog-routes";
import { ApiError } from "@/lib/api-client";
import { parseRatingAverage, verificationBadges } from "@/lib/catalog-display";
import { cn } from "@/lib/utils";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 404) {
      return "This storefront could not be found.";
    }

    return error.message;
  }

  return "We couldn't load this storefront. Please try again.";
}

export function DesignerStorefrontContent({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const limit = 12;

  const { data, isLoading, isError, error, refetch, isFetching } = useDesigner(
    slug,
    { page, limit },
  );

  if (isLoading) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <div className="h-40 animate-pulse rounded-2xl bg-muted" />
        <div className="mt-10">
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
        <CatalogErrorState
          message={catalogErrorMessage(error ?? new Error("Not found"))}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const { designer, products } = data;
  const badge = verificationBadges[designer.verificationLevel];
  const location = [designer.city, designer.state].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <Link href={catalogRoutes.designers} className="hover:text-primary hover:underline">
          Designer storefronts
        </Link>
        <span aria-hidden> / </span>
        <span className="font-medium text-foreground">{designer.storeName}</span>
      </nav>

      <header className="mt-6 flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:p-8">
        {designer.logoUrl ? (
          <span
            className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary"
            style={{
              backgroundImage: `url(${designer.logoUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
            aria-hidden
          />
        ) : (
          <span className="bg-brand-gradient grid size-24 shrink-0 place-items-center rounded-full font-display text-3xl font-bold text-white">
            {designer.storeName.charAt(0)}
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-bold sm:text-4xl">
              {designer.storeName}
            </h1>
            {badge && (
              <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">
                <ShieldCheck className="size-3.5" />
                {badge}
              </span>
            )}
          </div>

          {designer.bio && (
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {designer.bio}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Star className="size-4 fill-current text-highlight" />
              {parseRatingAverage(designer.ratingAverage).toFixed(1)} (
              {designer.ratingCount} reviews)
            </span>
            {location && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" />
                {location}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="size-4" />
              {designer.averageLeadTimeDays} day lead time
            </span>
            <span>
              {designer.isAcceptingOrders
                ? "Accepting orders"
                : "Not accepting orders"}
            </span>
          </div>
        </div>
      </header>

      <section className="mt-12" aria-labelledby="designer-products-heading">
        <SectionHeader
          id="designer-products-heading"
          title="Shop this storefront"
          subtitle={`${products.meta.totalItems} listing${products.meta.totalItems === 1 ? "" : "s"} available`}
        />

        {products.items.length === 0 ? (
          <CatalogEmptyState
            title="No products listed yet"
            message="This designer hasn't published any products to the marketplace."
          />
        ) : (
          <div aria-busy={isFetching}>
            <ListingGrid products={products.items} />
          </div>
        )}

        {products.meta.totalPages > 1 && (
          <PaginationBar
            slug={slug}
            page={products.meta.page}
            totalPages={products.meta.totalPages}
            hasNextPage={products.meta.hasNextPage}
            hasPreviousPage={products.meta.hasPreviousPage}
          />
        )}
      </section>
    </div>
  );
}

function PaginationBar({
  slug,
  page,
  totalPages,
  hasNextPage,
  hasPreviousPage,
}: {
  slug: string;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}) {
  return (
    <nav
      className="mt-8 flex items-center justify-between gap-4"
      aria-label="Product pagination"
    >
      {hasPreviousPage ? (
        <Link
          href={`${catalogRoutes.designer(slug)}?page=${page - 1}`}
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
          href={`${catalogRoutes.designer(slug)}?page=${page + 1}`}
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
