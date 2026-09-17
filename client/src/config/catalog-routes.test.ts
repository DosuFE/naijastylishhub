import { describe, expect, it } from "vitest";

import { catalogRoutes, catalogRouteMap } from "@/config/catalog-routes";
import {
  HOME_CATEGORY_TREE_QUERY_KEY,
  HOME_DESIGNERS_QUERY,
  HOME_FEATURED_PRODUCTS_QUERY,
  HOME_NEW_ARRIVALS_QUERY,
  HOME_TRENDING_QUERY,
} from "@/features/storefront/lib/home-catalog-queries";
import { queryKeys } from "@/lib/query-client";
import { stableCatalogParams } from "@/lib/catalog-query";
import {
  catalogSearchParamsToProductQuery,
  parseCatalogSearchParams,
} from "@/schemas/catalog-search.schema";

describe("catalog route architecture", () => {
  it("keeps brand and designer routes separate", () => {
    expect(catalogRouteMap.productBrands.route).toBe("/brands");
    expect(catalogRouteMap.productBrand.route).toBe("/brand-store/[slug]");
    expect(catalogRouteMap.designers.route).toBe("/designers");
    expect(catalogRouteMap.designerStorefront.route).toBe("/designer/[slug]");
  });

  it("builds canonical designer and brand-store URLs", () => {
    expect(catalogRoutes.designer("adeyemi-couture")).toBe(
      "/designer/adeyemi-couture",
    );
    expect(catalogRoutes.brandStore("swiss-voile")).toBe(
      "/brand-store/swiss-voile",
    );
    expect(catalogRoutes.legacyDesigner("adeyemi-couture")).toBe(
      "/brand/adeyemi-couture",
    );
  });

  it("encodes slug segments in catalog routes", () => {
    expect(catalogRoutes.category("men/agbada")).toBe(
      "/c/men%2Fagbada",
    );
  });
});

describe("catalog hydration query keys", () => {
  it("matches search prefetch keys with client product hooks", () => {
    const params = catalogSearchParamsToProductQuery(
      parseCatalogSearchParams(
        new URLSearchParams("q=kaftan&page=1&limit=20&sortBy=soldCount"),
      ),
    );

    const stable = stableCatalogParams(params);
    const prefetchKey = queryKeys.catalog.products(stable);
    const hookKey = queryKeys.catalog.products({
      sortBy: "soldCount",
      page: 1,
      limit: 20,
      q: "kaftan",
    });

    expect(prefetchKey).toEqual(hookKey);
  });

  it("matches designer prefetch keys with paginated hook params", () => {
    const params = stableCatalogParams({ page: 2, limit: 12 });
    const slug = "adeyemi-couture";

    expect(queryKeys.catalog.designer(slug, params)).toEqual(
      queryKeys.catalog.designer(slug, { limit: 12, page: 2 }),
    );
  });
});

describe("home catalog query constants", () => {
  it("defines the expected home product and designer params", () => {
    expect(HOME_NEW_ARRIVALS_QUERY).toEqual({
      limit: 6,
      page: 1,
      sortBy: "createdAt",
      sortOrder: "DESC",
    });
    expect(HOME_FEATURED_PRODUCTS_QUERY).toEqual({ limit: 6 });
    expect(HOME_TRENDING_QUERY).toEqual({
      limit: 8,
      page: 1,
      sortBy: "soldCount",
      sortOrder: "DESC",
    });
    expect(HOME_DESIGNERS_QUERY).toEqual({
      limit: 6,
      sortBy: "ratingAverage",
      sortOrder: "DESC",
    });
  });
});

describe("home hydration query keys", () => {
  it("matches category tree prefetch keys with useCategoryTree", () => {
    expect(HOME_CATEGORY_TREE_QUERY_KEY).toEqual(queryKeys.catalog.categoryTree);
  });

  it("matches new arrivals prefetch keys with useProducts", () => {
    const stable = stableCatalogParams(HOME_NEW_ARRIVALS_QUERY);

    expect(queryKeys.catalog.products(stable)).toEqual(
      queryKeys.catalog.products(HOME_NEW_ARRIVALS_QUERY),
    );
  });

  it("matches featured products prefetch keys with useFeaturedProducts", () => {
    const stable = stableCatalogParams(HOME_FEATURED_PRODUCTS_QUERY);

    expect(queryKeys.catalog.featuredProducts(stable)).toEqual(
      queryKeys.catalog.featuredProducts(HOME_FEATURED_PRODUCTS_QUERY),
    );
  });

  it("matches trending prefetch keys with useProducts", () => {
    const stable = stableCatalogParams(HOME_TRENDING_QUERY);

    expect(queryKeys.catalog.products(stable)).toEqual(
      queryKeys.catalog.products(HOME_TRENDING_QUERY),
    );
  });

  it("matches featured designers prefetch keys with useDesigners", () => {
    const stable = stableCatalogParams(HOME_DESIGNERS_QUERY);

    expect(queryKeys.catalog.designers(stable)).toEqual(
      queryKeys.catalog.designers(HOME_DESIGNERS_QUERY),
    );
  });

  it("keeps new arrivals and trending product keys distinct", () => {
    expect(queryKeys.catalog.products(HOME_NEW_ARRIVALS_QUERY)).not.toEqual(
      queryKeys.catalog.products(HOME_TRENDING_QUERY),
    );
  });
});
