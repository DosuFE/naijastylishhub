import { describe, expect, it, vi, beforeEach } from "vitest";

import { queryKeys } from "@/lib/query-client";
import { stableCatalogParams } from "@/lib/catalog-query";
import {
  BRAND_PRODUCT_GRID_QUERY,
  BRANDS_DIRECTORY_QUERY,
  CATEGORY_PRODUCT_GRID_QUERY,
  DESIGNERS_DIRECTORY_QUERY,
  isDepartmentCategory,
  prefetchBrandPageProducts,
  prefetchBrands,
  prefetchCategoryPageProducts,
  prefetchDefaultSearchResults,
  prefetchCategoryTree,
  prefetchDesigners,
  prefetchHomePageCatalog,
} from "@/lib/catalog-prefetch";
import {
  catalogSearchParamsToProductQuery,
  DEFAULT_CATALOG_SEARCH,
  parseCatalogSearchParams,
} from "@/schemas/catalog-search.schema";
import type { CategoryPublicDetail } from "@/types/catalog";

const prefetchQuery = vi.fn();

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();

  return {
    ...actual,
    dehydrate: vi.fn(),
    HydrationBoundary: ({ children }: { children: React.ReactNode }) => children,
  };
});

function createQueryClient() {
  return {
    prefetchQuery,
    getQueryData: vi.fn(),
  } as unknown as import("@tanstack/react-query").QueryClient;
}

function departmentCategory(
  overrides: Partial<CategoryPublicDetail> = {},
): CategoryPublicDetail {
  return {
    id: "dept-1",
    name: "Men",
    slug: "men",
    description: "Men's fashion",
    depth: 0,
    children: [
      {
        id: "child-1",
        name: "Agbada",
        slug: "agbada",
        description: null,
        productCount: 2,
        imageUrl: null,
        iconName: null,
      },
    ],
    breadcrumb: [{ id: "dept-1", name: "Men", slug: "men" }],
    culturalMeaning: null,
    originRegion: null,
    occasions: [],
    imageUrl: null,
    iconName: null,
    metaTitle: null,
    metaDescription: null,
    productCount: 0,
    ...overrides,
  };
}

function leafCategory(
  overrides: Partial<CategoryPublicDetail> = {},
): CategoryPublicDetail {
  return departmentCategory({
    depth: 1,
    children: [],
    slug: "agbada",
    name: "Agbada",
    ...overrides,
  });
}

describe("HP-7E.1 directory prefetch query keys", () => {
  beforeEach(() => {
    prefetchQuery.mockReset();
    prefetchQuery.mockResolvedValue(undefined);
  });

  it("matches clean /search default params with SearchResultsContent", () => {
    const clientQuery = catalogSearchParamsToProductQuery(
      parseCatalogSearchParams(new URLSearchParams()),
    );
    const prefetchQueryParams = catalogSearchParamsToProductQuery(
      DEFAULT_CATALOG_SEARCH,
    );

    expect(stableCatalogParams(prefetchQueryParams)).toEqual(
      stableCatalogParams(clientQuery),
    );
    expect(queryKeys.catalog.products(stableCatalogParams(clientQuery))).toEqual(
      queryKeys.catalog.products(stableCatalogParams(prefetchQueryParams)),
    );
  });

  it("prefetches default search with the client browse query key", async () => {
    const queryClient = createQueryClient();

    await prefetchDefaultSearchResults(queryClient);

    expect(prefetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: queryKeys.catalog.products(
          stableCatalogParams({ page: 1, limit: 24 }),
        ),
      }),
    );
  });

  it("prefetches the category tree key used by useCategoryTree", async () => {
    const queryClient = createQueryClient();

    await prefetchCategoryTree(queryClient);

    expect(prefetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: queryKeys.catalog.categoryTree,
        queryFn: expect.any(Function),
        staleTime: expect.any(Number),
      }),
    );
  });

  it("does not duplicate category tree prefetch in prefetchHomePageCatalog", async () => {
    const queryClient = createQueryClient();

    await prefetchHomePageCatalog(queryClient);

    const categoryTreeCalls = prefetchQuery.mock.calls.filter(([options]) =>
      JSON.stringify(options.queryKey) ===
      JSON.stringify(queryKeys.catalog.categoryTree),
    );

    expect(categoryTreeCalls).toHaveLength(0);
    expect(prefetchQuery).toHaveBeenCalledTimes(4);
  });

  it("prefetches brands directory page 1 with name ASC", async () => {
    const queryClient = createQueryClient();

    await prefetchBrands(queryClient, BRANDS_DIRECTORY_QUERY);

    expect(prefetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: queryKeys.catalog.brands(
          stableCatalogParams({
            page: 1,
            limit: 24,
            sortBy: "name",
            sortOrder: "ASC",
          }),
        ),
      }),
    );
  });

  it("matches brands directory prefetch keys with useBrands page 1", () => {
    expect(queryKeys.catalog.brands(stableCatalogParams(BRANDS_DIRECTORY_QUERY))).toEqual(
      queryKeys.catalog.brands({
        page: 1,
        limit: 24,
        sortBy: "name",
        sortOrder: "ASC",
      }),
    );
  });

  it("prefetches designers directory with the exact client query", async () => {
    const queryClient = createQueryClient();

    await prefetchDesigners(queryClient, DESIGNERS_DIRECTORY_QUERY);

    expect(prefetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: queryKeys.catalog.designers(
          stableCatalogParams(DESIGNERS_DIRECTORY_QUERY),
        ),
      }),
    );
  });

  it("matches designers directory prefetch keys with DesignersDirectory", () => {
    expect(
      queryKeys.catalog.designers(stableCatalogParams(DESIGNERS_DIRECTORY_QUERY)),
    ).toEqual(
      queryKeys.catalog.designers({
        limit: 48,
        sortBy: "storeName",
        sortOrder: "ASC",
      }),
    );
  });
});

describe("HP-7E.1 leaf category and brand product prefetch", () => {
  beforeEach(() => {
    prefetchQuery.mockReset();
    prefetchQuery.mockResolvedValue(undefined);
  });

  it("identifies department categories the same way as CategoryPageContent", () => {
    expect(isDepartmentCategory(departmentCategory())).toBe(true);
    expect(isDepartmentCategory(leafCategory())).toBe(false);
  });

  it("prefetches leaf category products with CategoryProductGrid params", async () => {
    const queryClient = createQueryClient();
    const category = leafCategory({ slug: "agbada" });

    await prefetchCategoryPageProducts(queryClient, "agbada", category);

    expect(prefetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: queryKeys.catalog.products(
          stableCatalogParams({
            ...CATEGORY_PRODUCT_GRID_QUERY,
            category: "agbada",
          }),
        ),
      }),
    );
  });

  it("does not prefetch products for department categories", async () => {
    const queryClient = createQueryClient();

    await prefetchCategoryPageProducts(
      queryClient,
      "men",
      departmentCategory(),
    );

    expect(prefetchQuery).not.toHaveBeenCalled();
  });

  it("prefetches brand store products with BrandProductGrid params", async () => {
    const queryClient = createQueryClient();

    await prefetchBrandPageProducts(queryClient, "swiss-voile");

    expect(prefetchQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: queryKeys.catalog.products(
          stableCatalogParams({
            ...BRAND_PRODUCT_GRID_QUERY,
            brand: "swiss-voile",
          }),
        ),
      }),
    );
  });

  it("matches brand product grid prefetch keys with BrandProductGrid", () => {
    const slug = "swiss-voile";

    expect(
      queryKeys.catalog.products(
        stableCatalogParams({
          ...BRAND_PRODUCT_GRID_QUERY,
          brand: slug,
        }),
      ),
    ).toEqual(
      queryKeys.catalog.products({
        brand: slug,
        limit: 12,
        page: 1,
        sortBy: "createdAt",
        sortOrder: "DESC",
      }),
    );
  });
});
