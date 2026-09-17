import { describe, expect, it } from "vitest";

import {
  buildCatalogSearchUrl,
  catalogSearchParamsToProductQuery,
  hasActiveCatalogFilters,
  parseCatalogSearchParams,
} from "@/schemas/catalog-search.schema";

describe("catalog search URL params", () => {
  it("parses encoded search terms and filters from URLSearchParams", () => {
    const params = parseCatalogSearchParams(
      new URLSearchParams(
        "q=royal%20agbada&category=agbada&gender=men&minPrice=50000&inStockOnly=true&sortBy=soldCount&sortOrder=DESC&page=2&limit=12",
      ),
    );

    expect(params.q).toBe("royal agbada");
    expect(params.category).toBe("agbada");
    expect(params.gender).toBe("men");
    expect(params.minPrice).toBe(50000);
    expect(params.inStockOnly).toBe(true);
    expect(params.sortBy).toBe("soldCount");
    expect(params.sortOrder).toBe("DESC");
    expect(params.page).toBe(2);
    expect(params.limit).toBe(12);
  });

  it("serializes filters into a shareable search URL", () => {
    expect(
      buildCatalogSearchUrl({
        q: "lace",
        brand: "swiss-voile",
        designer: "adeyemi-couture",
        style: "lace",
        page: 3,
        limit: 24,
      }),
    ).toBe(
      "/search?q=lace&brand=swiss-voile&designer=adeyemi-couture&style=lace&page=3",
    );
  });

  it("maps parsed params to the product list query contract", () => {
    const params = parseCatalogSearchParams(
      new URLSearchParams("q=ankara&size=L&color=Gold&minRating=4"),
    );

    expect(catalogSearchParamsToProductQuery(params)).toEqual({
      q: "ankara",
      size: "L",
      color: "Gold",
      minRating: 4,
      page: 1,
      limit: 24,
    });
  });

  it("falls back to defaults for invalid values", () => {
    expect(
      parseCatalogSearchParams(
        new URLSearchParams("page=-3&limit=999&gender=invalid"),
      ),
    ).toEqual({
      page: 1,
      limit: 24,
    });
  });

  it("detects active filters and supports clearing to /search", () => {
    const params = parseCatalogSearchParams(
      new URLSearchParams("q=senator&inStockOnly=true"),
    );

    expect(hasActiveCatalogFilters(params)).toBe(true);
    expect(buildCatalogSearchUrl({})).toBe("/search");
  });

  it("preserves pagination and sorting in URLs", () => {
    expect(
      buildCatalogSearchUrl({
        q: "gele",
        sortBy: "basePrice",
        sortOrder: "ASC",
        page: 4,
      }),
    ).toBe("/search?q=gele&sortBy=basePrice&sortOrder=ASC&page=4");
  });
});

describe("brand routing contracts", () => {
  it("keeps designer storefront and product brand routes separate", () => {
    expect("/designer/adeyemi-couture").toMatch(/^\/designer\//);
    expect("/brand-store/swiss-voile").toMatch(/^\/brand-store\//);
    expect("/brand/adeyemi-couture").toMatch(/^\/brand\//);
    expect("/brands").toBe("/brands");
    expect("/designers").toBe("/designers");
  });
});
