"use client";

import Link from "next/link";
import { ShieldCheck, Star } from "lucide-react";

import {
  CatalogEmptyState,
  CatalogErrorState,
  DesignerCardSkeleton,
} from "@/components/catalog/catalog-states";
import { parseRatingAverage, verificationBadges } from "@/lib/catalog-display";
import { ApiError } from "@/lib/api-client";
import { catalogRoutes } from "@/config/catalog-routes";
import { useDesigners } from "@/features/catalog/hooks/use-catalog";
import { HOME_DESIGNERS_QUERY } from "@/features/storefront/lib/home-catalog-queries";
import type { DesignerListQuery } from "@/types/catalog";

function catalogErrorMessage(error: Error): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return "We couldn't load designers right now. Please try again.";
}

export function FeaturedDesignersRail({
  params = HOME_DESIGNERS_QUERY,
}: {
  params?: DesignerListQuery;
}) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useDesigners(params);

  if (isLoading) {
    return (
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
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
      />
    );
  }

  if (!data?.items.length) {
    return (
      <CatalogEmptyState
        title="No featured designers yet"
        message="Verified storefronts will appear here once they join the marketplace."
      />
    );
  }

  return (
    <ul
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6"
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
              className="flex h-full flex-col items-center gap-2 rounded-xl border border-border bg-card p-4 text-center transition-all hover:border-brand-300 hover:shadow-brand"
            >
              {designer.logoUrl ? (
                <span
                  className="grid size-12 place-items-center overflow-hidden rounded-full bg-secondary"
                  style={{
                    backgroundImage: `url(${designer.logoUrl})`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                  aria-hidden
                />
              ) : (
                <span className="bg-brand-gradient grid size-12 place-items-center rounded-full font-display text-base font-bold text-white">
                  {designer.storeName.charAt(0)}
                </span>
              )}

              <span className="line-clamp-1 text-sm font-semibold">
                {designer.storeName}
              </span>
              <span className="line-clamp-2 text-xs text-muted-foreground">
                {specialty}
              </span>

              {badge && (
                <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-primary">
                  <ShieldCheck className="size-3" />
                  {badge}
                </span>
              )}

              <span className="mt-auto inline-flex items-center gap-1 pt-1 text-xs text-muted-foreground">
                <Star className="size-3 fill-current text-highlight" />
                {parseRatingAverage(designer.ratingAverage).toFixed(1)}
                {designer.state && (
                  <>
                    <span aria-hidden>·</span>
                    {designer.state}
                  </>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
