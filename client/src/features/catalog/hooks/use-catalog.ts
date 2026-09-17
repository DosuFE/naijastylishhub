"use client";

import { useQuery } from "@tanstack/react-query";

import { queryKeys, STALE_TIME } from "@/lib/query-client";
import { stableCatalogParams } from "@/lib/catalog-query";
import { catalogService } from "@/services/catalog.service";
import type {
  BrandListQuery,
  DesignerListQuery,
  DesignerProductsQuery,
  FeaturedProductsQuery,
  ProductListQuery,
} from "@/types/catalog";

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.catalog.categories,
    queryFn: catalogService.getCategories,
    staleTime: STALE_TIME.categories,
  });
}

export function useCategoryTree() {
  return useQuery({
    queryKey: queryKeys.catalog.categoryTree,
    queryFn: catalogService.getCategoryTree,
    staleTime: STALE_TIME.categories,
  });
}

export function useCategory(slug: string) {
  return useQuery({
    queryKey: queryKeys.catalog.category(slug),
    queryFn: () => catalogService.getCategoryBySlug(slug),
    enabled: Boolean(slug),
    staleTime: STALE_TIME.categories,
  });
}

export function useBrands(params: BrandListQuery = {}) {
  const stableParams = stableCatalogParams(params);

  return useQuery({
    queryKey: queryKeys.catalog.brands(stableParams),
    queryFn: () => catalogService.getBrands(stableParams),
    staleTime: STALE_TIME.brands,
  });
}

export function useBrand(slug: string) {
  return useQuery({
    queryKey: queryKeys.catalog.brand(slug),
    queryFn: () => catalogService.getBrandBySlug(slug),
    enabled: Boolean(slug),
    staleTime: STALE_TIME.brands,
  });
}

export function useDesigners(params: DesignerListQuery = {}) {
  const stableParams = stableCatalogParams(params);

  return useQuery({
    queryKey: queryKeys.catalog.designers(stableParams),
    queryFn: () => catalogService.getDesigners(stableParams),
    staleTime: STALE_TIME.designers,
  });
}

export function useDesigner(
  slug: string,
  productsParams: DesignerProductsQuery = {},
) {
  const stableProductsParams = stableCatalogParams(productsParams);

  return useQuery({
    queryKey: queryKeys.catalog.designer(slug, stableProductsParams),
    queryFn: () =>
      catalogService.getDesignerBySlug(slug, stableProductsParams),
    enabled: Boolean(slug),
    staleTime: STALE_TIME.designers,
  });
}

export function useProducts(params: ProductListQuery = {}) {
  const stableParams = stableCatalogParams(params);

  return useQuery({
    queryKey: queryKeys.catalog.products(stableParams),
    queryFn: () => catalogService.getProducts(stableParams),
    staleTime: STALE_TIME.products,
  });
}

export function useFeaturedProducts(params: FeaturedProductsQuery = {}) {
  const stableParams = stableCatalogParams(params);

  return useQuery({
    queryKey: queryKeys.catalog.featuredProducts(stableParams),
    queryFn: () => catalogService.getFeaturedProducts(stableParams),
    staleTime: STALE_TIME.products,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: queryKeys.catalog.product(slug),
    queryFn: () => catalogService.getProductBySlug(slug),
    enabled: Boolean(slug),
    staleTime: STALE_TIME.products,
  });
}
