import { describe, expect, it } from "vitest";

import {
  buildCatalogQueryString,
  encodeCatalogSlug,
  stableCatalogParams,
} from "@/lib/catalog-query";
import { queryKeys } from "@/lib/query-client";

describe("catalog-query utilities", () => {
  it("encodes slug path segments safely", () => {
    expect(encodeCatalogSlug("men/agbada")).toBe("men%2Fagbada");
    expect(encodeCatalogSlug(" lace ")).toBe("lace");
  });

  it("serializes query parameters in a stable order", () => {
    expect(
      buildCatalogQueryString({
        limit: 20,
        page: 2,
        q: "agbada",
        sortOrder: "DESC",
      }),
    ).toBe("?limit=20&page=2&q=agbada&sortOrder=DESC");
  });

  it("drops empty values from query params", () => {
    expect(
      buildCatalogQueryString({
        page: 1,
        q: "",
        category: undefined,
      }),
    ).toBe("?page=1");
  });

  it("produces deterministic catalog query keys", () => {
    const left = queryKeys.catalog.products({
      page: 1,
      limit: 20,
      category: "men",
    });
    const right = queryKeys.catalog.products({
      category: "men",
      limit: 20,
      page: 1,
    });

    expect(left).toEqual(right);
  });

  it("normalizes params objects for stable keys", () => {
    expect(
      stableCatalogParams({
        b: 2,
        a: 1,
        empty: "",
        missing: undefined,
      }),
    ).toEqual({ a: 1, b: 2 });
  });
});
