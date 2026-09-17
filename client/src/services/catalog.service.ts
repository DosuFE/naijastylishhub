import { apiRequest } from "@/lib/api-client";
import {
  buildCatalogQueryString,
  encodeCatalogSlug,
} from "@/lib/catalog-query";
import type { PaginatedData } from "@/types/api";
import type {
  BrandListQuery,
  BrandPublicDetail,
  BrandPublicSummary,
  CategoryPublicDetail,
  CategoryPublicSummary,
  CategoryTreeNode,
  DesignerListQuery,
  DesignerProductsQuery,
  DesignerPublicDetailResponse,
  DesignerPublicSummary,
  FeaturedProductsQuery,
  ProductCard,
  ProductDetail,
  ProductListQuery,
} from "@/types/catalog";

export const catalogService = {
  getCategories(): Promise<CategoryPublicSummary[]> {
    return apiRequest<CategoryPublicSummary[]>({
      method: "GET",
      url: "/categories",
    });
  },

  getCategoryTree(): Promise<CategoryTreeNode[]> {
    return apiRequest<CategoryTreeNode[]>({
      method: "GET",
      url: "/categories/tree",
    });
  },

  getCategoryBySlug(slug: string): Promise<CategoryPublicDetail> {
    return apiRequest<CategoryPublicDetail>({
      method: "GET",
      url: `/categories/${encodeCatalogSlug(slug)}`,
    });
  },

  getBrands(params: BrandListQuery = {}): Promise<PaginatedData<BrandPublicSummary>> {
    return apiRequest<PaginatedData<BrandPublicSummary>>({
      method: "GET",
      url: `/brands${buildCatalogQueryString(params)}`,
    });
  },

  getBrandBySlug(slug: string): Promise<BrandPublicDetail> {
    return apiRequest<BrandPublicDetail>({
      method: "GET",
      url: `/brands/${encodeCatalogSlug(slug)}`,
    });
  },

  getDesigners(
    params: DesignerListQuery = {},
  ): Promise<PaginatedData<DesignerPublicSummary>> {
    return apiRequest<PaginatedData<DesignerPublicSummary>>({
      method: "GET",
      url: `/designers${buildCatalogQueryString(params)}`,
    });
  },

  getDesignerBySlug(
    slug: string,
    productsParams: DesignerProductsQuery = {},
  ): Promise<DesignerPublicDetailResponse> {
    return apiRequest<DesignerPublicDetailResponse>({
      method: "GET",
      url: `/designers/${encodeCatalogSlug(slug)}${buildCatalogQueryString(productsParams)}`,
    });
  },

  getProducts(params: ProductListQuery = {}): Promise<PaginatedData<ProductCard>> {
    return apiRequest<PaginatedData<ProductCard>>({
      method: "GET",
      url: `/products${buildCatalogQueryString(params)}`,
    });
  },

  getFeaturedProducts(params: FeaturedProductsQuery = {}): Promise<ProductCard[]> {
    return apiRequest<ProductCard[]>({
      method: "GET",
      url: `/products/featured${buildCatalogQueryString(params)}`,
    });
  },

  getProductBySlug(slug: string): Promise<ProductDetail> {
    return apiRequest<ProductDetail>({
      method: "GET",
      url: `/products/${encodeCatalogSlug(slug)}`,
    });
  },
};
