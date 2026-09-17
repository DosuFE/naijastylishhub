import type { QueryClient } from "@tanstack/react-query";

import {
  HOME_DESIGNERS_QUERY,
  HOME_FEATURED_PRODUCTS_QUERY,
  HOME_NEW_ARRIVALS_QUERY,
  HOME_TRENDING_QUERY,
} from "@/features/storefront/lib/home-catalog-queries";
import {
  loadBrandBySlug,
  loadCategoryBySlug,
  loadDesignerBySlug,
  loadProductBySlug,
} from "@/lib/catalog-server-loaders";
import { queryKeys, STALE_TIME } from "@/lib/query-client";
import { stableCatalogParams } from "@/lib/catalog-query";
import { catalogService } from "@/services/catalog.service";
import type {
  BrandListQuery,
  CategoryPublicDetail,
  DesignerListQuery,
  DesignerProductsQuery,
  FeaturedProductsQuery,
  ProductListQuery,
} from "@/types/catalog";
import {
  catalogSearchParamsToProductQuery,
  DEFAULT_CATALOG_SEARCH,
  parseCatalogSearchParams,
} from "@/schemas/catalog-search.schema";

/** Matches {@link BrandsDirectory} default first-page query. */
export const BRANDS_DIRECTORY_QUERY = {
  page: 1,
  limit: 24,
  sortBy: "name",
  sortOrder: "ASC",
} as const satisfies BrandListQuery;

/** Matches {@link DesignersDirectory} query (no pagination in the UI). */
export const DESIGNERS_DIRECTORY_QUERY = {
  limit: 48,
  sortBy: "storeName",
  sortOrder: "ASC",
} as const satisfies DesignerListQuery;

/** Matches {@link CategoryProductGrid} default params. */
export const CATEGORY_PRODUCT_GRID_QUERY = {
  page: 1,
  limit: 8,
  sortBy: "createdAt",
  sortOrder: "DESC",
} as const satisfies Omit<ProductListQuery, "category">;

/** Matches {@link BrandProductGrid} default params. */
export const BRAND_PRODUCT_GRID_QUERY = {
  page: 1,
  limit: 12,
  sortBy: "createdAt",
  sortOrder: "DESC",
} as const satisfies Omit<ProductListQuery, "brand">;

export function isDepartmentCategory(category: CategoryPublicDetail): boolean {
  return category.children.length > 0 && category.depth === 0;
}

export async function prefetchCategory(
  queryClient: QueryClient,
  slug: string,
) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.category(slug),
    queryFn: () => loadCategoryBySlug(slug),
    staleTime: STALE_TIME.categories,
  });
}

export async function prefetchProduct(
  queryClient: QueryClient,
  slug: string,
) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.product(slug),
    queryFn: () => loadProductBySlug(slug),
    staleTime: STALE_TIME.products,
  });
}

export async function prefetchDesigner(
  queryClient: QueryClient,
  slug: string,
  productsParams: DesignerProductsQuery = { page: 1, limit: 12 },
) {
  const stableProductsParams = stableCatalogParams(productsParams);

  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.designer(slug, stableProductsParams),
    queryFn: () => loadDesignerBySlug(slug, stableProductsParams),
    staleTime: STALE_TIME.designers,
  });
}

export async function prefetchBrand(queryClient: QueryClient, slug: string) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.brand(slug),
    queryFn: () => loadBrandBySlug(slug),
    staleTime: STALE_TIME.brands,
  });
}

export async function prefetchSearchResults(
  queryClient: QueryClient,
  searchParams: URLSearchParams,
) {
  const params = catalogSearchParamsToProductQuery(
    parseCatalogSearchParams(searchParams),
  );
  const stableParams = stableCatalogParams(params);

  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.products(stableParams),
    queryFn: () => catalogService.getProducts(stableParams),
    staleTime: STALE_TIME.products,
  });
}

export async function prefetchDefaultSearchResults(queryClient: QueryClient) {
  await prefetchProducts(
    queryClient,
    catalogSearchParamsToProductQuery(DEFAULT_CATALOG_SEARCH),
  );
}

export async function prefetchBrands(
  queryClient: QueryClient,
  params: BrandListQuery = {},
) {
  const stableParams = stableCatalogParams(params);

  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.brands(stableParams),
    queryFn: () => catalogService.getBrands(stableParams),
    staleTime: STALE_TIME.brands,
  });
}

export async function prefetchCategoryPageProducts(
  queryClient: QueryClient,
  slug: string,
  category: CategoryPublicDetail,
) {
  if (isDepartmentCategory(category)) {
    return;
  }

  await prefetchProducts(queryClient, {
    ...CATEGORY_PRODUCT_GRID_QUERY,
    category: slug,
  });
}

export async function prefetchBrandPageProducts(
  queryClient: QueryClient,
  slug: string,
) {
  await prefetchProducts(queryClient, {
    ...BRAND_PRODUCT_GRID_QUERY,
    brand: slug,
  });
}

export async function prefetchCategoryTree(queryClient: QueryClient) {
  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.categoryTree,
    queryFn: catalogService.getCategoryTree,
    staleTime: STALE_TIME.categories,
  });
}

export async function prefetchProducts(
  queryClient: QueryClient,
  params: ProductListQuery = {},
) {
  const stableParams = stableCatalogParams(params);

  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.products(stableParams),
    queryFn: () => catalogService.getProducts(stableParams),
    staleTime: STALE_TIME.products,
  });
}

export async function prefetchFeaturedProducts(
  queryClient: QueryClient,
  params: FeaturedProductsQuery = {},
) {
  const stableParams = stableCatalogParams(params);

  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.featuredProducts(stableParams),
    queryFn: () => catalogService.getFeaturedProducts(stableParams),
    staleTime: STALE_TIME.products,
  });
}

export async function prefetchDesigners(
  queryClient: QueryClient,
  params: DesignerListQuery = {},
) {
  const stableParams = stableCatalogParams(params);

  await queryClient.prefetchQuery({
    queryKey: queryKeys.catalog.designers(stableParams),
    queryFn: () => catalogService.getDesigners(stableParams),
    staleTime: STALE_TIME.designers,
  });
}

/** Category tree is prefetched in the root layout (HP-8.1). */
export async function prefetchHomePageCatalog(queryClient: QueryClient) {
  await Promise.all([
    prefetchProducts(queryClient, HOME_NEW_ARRIVALS_QUERY),
    prefetchFeaturedProducts(queryClient, HOME_FEATURED_PRODUCTS_QUERY),
    prefetchProducts(queryClient, HOME_TRENDING_QUERY),
    prefetchDesigners(queryClient, HOME_DESIGNERS_QUERY),
  ]);
}
