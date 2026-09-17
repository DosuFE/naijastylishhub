import type { CatalogSearchParams } from "@/schemas/catalog-search.schema";
import { buildCatalogSearchUrl } from "@/schemas/catalog-search.schema";

/** Canonical client routes for the public catalog domain. */
export const catalogRoutes = {
  search: (params: Partial<CatalogSearchParams> = {}) =>
    buildCatalogSearchUrl(params),
  categories: "/categories",
  category: (slug: string) => `/c/${encodeURIComponent(slug)}`,
  product: (slug: string) => `/product/${encodeURIComponent(slug)}`,
  brands: "/brands",
  brandStore: (slug: string) => `/brand-store/${encodeURIComponent(slug)}`,
  designers: "/designers",
  designer: (slug: string) => `/designer/${encodeURIComponent(slug)}`,
  /** Legacy alias — redirects to `designer()`. */
  legacyDesigner: (slug: string) => `/brand/${encodeURIComponent(slug)}`,
} as const;

export const catalogRouteMap = {
  productSearch: { route: "/search", api: "GET /products" },
  productCategory: {
    route: "/c/[slug]",
    api: "GET /categories/:slug + GET /products?category=",
  },
  productDetail: { route: "/product/[slug]", api: "GET /products/:slug" },
  productBrands: { route: "/brands", api: "GET /brands" },
  productBrand: { route: "/brand-store/[slug]", api: "GET /brands/:slug" },
  designers: { route: "/designers", api: "GET /designers" },
  designerStorefront: {
    route: "/designer/[slug]",
    api: "GET /designers/:slug",
  },
} as const;

/**
 * Denormalized counters on category/brand/designer DTOs are maintained
 * asynchronously on the backend. Do not treat them as live inventory truth
 * until counter-maintenance is implemented in a later phase.
 */
export const DENORMALIZED_CATALOG_COUNT_FIELDS = [
  "CategoryPublicSummary.productCount",
  "BrandPublicSummary.productCount",
  "DesignerPublicSummary.productCount",
] as const;
