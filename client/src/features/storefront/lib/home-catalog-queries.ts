import type {
  DesignerListQuery,
  FeaturedProductsQuery,
  ProductListQuery,
} from "@/types/catalog";

import { queryKeys } from "@/lib/query-client";

/** Category discovery on the home page uses {@link useCategoryTree} with no params. */
export const HOME_CATEGORY_TREE_QUERY_KEY = queryKeys.catalog.categoryTree;

export const HOME_NEW_ARRIVALS_QUERY = {
  limit: 6,
  page: 1,
  sortBy: "createdAt",
  sortOrder: "DESC",
} as const satisfies ProductListQuery;

export const HOME_FEATURED_PRODUCTS_QUERY = {
  limit: 6,
} as const satisfies FeaturedProductsQuery;

export const HOME_TRENDING_QUERY = {
  limit: 8,
  page: 1,
  sortBy: "soldCount",
  sortOrder: "DESC",
} as const satisfies ProductListQuery;

export const HOME_DESIGNERS_QUERY = {
  limit: 6,
  sortBy: "ratingAverage",
  sortOrder: "DESC",
} as const satisfies DesignerListQuery;
