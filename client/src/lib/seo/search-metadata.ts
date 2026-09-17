import type { Metadata } from "next";

import { buildPageMetadata } from "@/lib/seo/metadata";

export const SEARCH_PAGE_TITLE = "Search products";

export const SEARCH_PAGE_DESCRIPTION =
  "Search and filter Nigerian fashion on NaijaStyleHub — Agbada, lace, Ankara, bridal and more.";

export const INDEX_FOLLOW_ROBOTS = { index: true, follow: true } as const;

export const NOINDEX_FOLLOW_ROBOTS = { index: false, follow: true } as const;

/** Catalog search query keys that change results or pagination on `/search`. */
export const SEARCH_METADATA_PARAM_KEYS = [
  "q",
  "category",
  "brand",
  "designer",
  "gender",
  "style",
  "size",
  "color",
  "minPrice",
  "maxPrice",
  "minRating",
  "inStockOnly",
  "sortBy",
  "sortOrder",
  "page",
  "limit",
] as const;

function hasDefinedSearchParam(
  searchParams: Record<string, string | string[] | undefined>,
): boolean {
  return Object.entries(searchParams).some(([, value]) => value !== undefined);
}

/**
 * Returns true when `/search` should be noindex.
 * Clean `/search` with no query string remains indexable.
 * Any supplied query/filter/sort/pagination parameter is noindex, including `page=1`.
 */
export function shouldNoindexSearchParams(
  searchParams: Record<string, string | string[] | undefined>,
): boolean {
  return hasDefinedSearchParam(searchParams);
}

export function buildSearchPageMetadata(
  searchParams: Record<string, string | string[] | undefined>,
): Metadata {
  return buildPageMetadata({
    title: SEARCH_PAGE_TITLE,
    description: SEARCH_PAGE_DESCRIPTION,
    canonicalPath: "/search",
    robots: shouldNoindexSearchParams(searchParams)
      ? NOINDEX_FOLLOW_ROBOTS
      : INDEX_FOLLOW_ROBOTS,
  });
}
