"use client";

import Link from "next/link";
import { ArrowRight, Clock, ShieldCheck, Star } from "lucide-react";

import {
  CatalogEmptyState,
  CatalogErrorState,
  DesignerCardSkeleton,
} from "@/components/catalog/catalog-states";
import { parseRatingAverage, verificationBadges } from "@/lib/catalog-display";
import { ApiError } from "@/lib/api-client";
import { catalogRoutes } from "@/config/catalog-routes";
import { useDesigners } from "@/features/catalog/hooks/use-catalog";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't load designers right now. Please try again.";
}

export function DesignersDirectory() {
  const { data, isLoading, isError, error, refetch, isFetching } = useDesigners(
    {
      limit: 48,
      sortBy: "storeName",
      sortOrder: "ASC",
    },
  );

  if (isLoading) {
    return (
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index}>
            <DesignerCardSkeleton />
          </li>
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
        title="No storefronts yet"
        message="Verified designers will appear here once they join the marketplace."
        className="mt-10"
      />
    );
  }

  return (
    <ul
      className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy={isFetching}
    >
      {data.items.map((designer) => {
        const badge = verificationBadges[designer.verificationLevel];
        const specialty =
          designer.bio?.split(".")[0]?.trim() ??
          "Nigerian fashion designer";

        return (
          <li key={designer.id}>
            <Link
              href={catalogRoutes.designer(designer.slug)}
              className="flex h-full gap-4 rounded-xl border border-border bg-card p-5 transition-all hover:border-brand-300 hover:shadow-brand"
            >
              {designer.logoUrl ? (
                <span
                  className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary"
                  style={{
                    backgroundImage: `url(${designer.logoUrl})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                  aria-hidden
                />
              ) : (
                <span className="bg-brand-gradient grid size-14 shrink-0 place-items-center rounded-full font-display text-lg font-bold text-white">
                  {designer.storeName.charAt(0)}
                </span>
              )}

              <div className="min-w-0">
                <h2 className="text-base font-semibold">{designer.storeName}</h2>
                <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">
                  {specialty}
                </p>

                {badge && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-primary">
                    <ShieldCheck className="size-3" />
                    {badge}
                  </span>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-3 fill-current text-highlight" />
                    {parseRatingAverage(designer.ratingAverage).toFixed(1)} (
                    {designer.ratingCount})
                  </span>
                  {designer.state && <span>{designer.state}</span>}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" />
                    {designer.averageLeadTimeDays} day lead time
                  </span>
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function DesignersDirectoryHeaderActions() {
  return (
    <Link
      href="/sell"
      className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
    >
      List your brand
      <ArrowRight className="size-4" />
    </Link>
  );
}
