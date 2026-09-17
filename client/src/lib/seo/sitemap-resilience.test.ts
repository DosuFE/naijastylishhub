import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api-error";
import { buildAbsoluteUrl } from "@/lib/seo/metadata";
import {
  isSitemapCatalogUnavailableError,
  warnSitemapCatalogFallback,
} from "@/lib/seo/sitemap-catalog-errors";
import { buildSitemap } from "@/lib/seo/sitemap";

const catalogMocks = vi.hoisted(() => ({
  getProducts: vi.fn(),
  getCategories: vi.fn(),
  getBrands: vi.fn(),
  getDesigners: vi.fn(),
}));

vi.mock("@/services/catalog.service", () => ({
  catalogService: catalogMocks,
}));

describe("isSitemapCatalogUnavailableError", () => {
  it("treats network failures as unavailable", () => {
    expect(
      isSitemapCatalogUnavailableError(
        new ApiError("Unable to reach NaijaStyleHub. Check your connection.", 0),
      ),
    ).toBe(true);
  });

  it("treats upstream gateway failures as unavailable", () => {
    expect(isSitemapCatalogUnavailableError(new ApiError("Bad gateway", 502))).toBe(
      true,
    );
    expect(
      isSitemapCatalogUnavailableError(new ApiError("Service unavailable", 503)),
    ).toBe(true);
    expect(isSitemapCatalogUnavailableError(new ApiError("Gateway timeout", 504))).toBe(
      true,
    );
  });

  it("does not treat auth or validation failures as unavailable", () => {
    expect(isSitemapCatalogUnavailableError(new ApiError("Unauthorized", 401))).toBe(
      false,
    );
    expect(isSitemapCatalogUnavailableError(new ApiError("Bad request", 400))).toBe(
      false,
    );
  });

  it("does not treat unknown errors as unavailable", () => {
    expect(isSitemapCatalogUnavailableError(new Error("unexpected"))).toBe(false);
  });
});

describe("warnSitemapCatalogFallback", () => {
  it("does not warn in production builds", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    warnSitemapCatalogFallback("Catalog API unavailable during sitemap generation.");

    expect(warnSpy).not.toHaveBeenCalled();

    warnSpy.mockRestore();
    vi.unstubAllEnvs();
  });

  it("warns outside production for diagnostics", () => {
    vi.stubEnv("NODE_ENV", "test");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    warnSitemapCatalogFallback("Catalog API unavailable during sitemap generation.");

    expect(warnSpy).toHaveBeenCalledOnce();

    warnSpy.mockRestore();
    vi.unstubAllEnvs();
  });
});

describe("buildSitemap resilience", () => {
  beforeEach(() => {
    catalogMocks.getProducts.mockReset();
    catalogMocks.getCategories.mockReset();
    catalogMocks.getBrands.mockReset();
    catalogMocks.getDesigners.mockReset();
  });

  it("returns static routes when the catalog API is unavailable", async () => {
    catalogMocks.getProducts.mockRejectedValue(
      new ApiError("Unable to reach NaijaStyleHub. Check your connection.", 0),
    );
    catalogMocks.getCategories.mockResolvedValue([]);
    catalogMocks.getBrands.mockResolvedValue({
      items: [],
      meta: { hasNextPage: false, page: 1, limit: 100, total: 0 },
    });
    catalogMocks.getDesigners.mockResolvedValue({
      items: [],
      meta: { hasNextPage: false, page: 1, limit: 100, total: 0 },
    });

    const entries = await buildSitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain(buildAbsoluteUrl("/"));
    expect(urls).toContain(buildAbsoluteUrl("/categories"));
    expect(urls.some((url) => url.includes("/product/"))).toBe(false);
  });

  it("includes dynamic catalog routes when the API succeeds", async () => {
    catalogMocks.getProducts.mockResolvedValue({
      items: [
        {
          id: "product-1",
          slug: "royal-blue-agbada",
          createdAt: "2026-01-15T10:00:00.000Z",
        },
      ],
      meta: { hasNextPage: false, page: 1, limit: 100, total: 1 },
    });
    catalogMocks.getCategories.mockResolvedValue([{ id: "cat-1", slug: "men", name: "Men" }]);
    catalogMocks.getBrands.mockResolvedValue({
      items: [{ id: "brand-1", slug: "swiss-voile", name: "Swiss Voile" }],
      meta: { hasNextPage: false, page: 1, limit: 100, total: 1 },
    });
    catalogMocks.getDesigners.mockResolvedValue({
      items: [{ id: "designer-1", slug: "adeyemi-couture", storeName: "Adeyemi" }],
      meta: { hasNextPage: false, page: 1, limit: 100, total: 1 },
    });

    const entries = await buildSitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain(buildAbsoluteUrl("/product/royal-blue-agbada"));
    expect(urls).toContain(buildAbsoluteUrl("/c/men"));
    expect(urls).toContain(buildAbsoluteUrl("/brand-store/swiss-voile"));
    expect(urls).toContain(buildAbsoluteUrl("/designer/adeyemi-couture"));
    expect(urls.every((url) => !url.includes("localhost:5000"))).toBe(true);
    expect(urls.every((url) => !url.includes("/api/v1"))).toBe(true);
  });

  it("rethrows unexpected API failures instead of hiding them", async () => {
    catalogMocks.getProducts.mockRejectedValue(new ApiError("Unauthorized", 401));
    catalogMocks.getCategories.mockResolvedValue([]);
    catalogMocks.getBrands.mockResolvedValue({
      items: [],
      meta: { hasNextPage: false, page: 1, limit: 100, total: 0 },
    });
    catalogMocks.getDesigners.mockResolvedValue({
      items: [],
      meta: { hasNextPage: false, page: 1, limit: 100, total: 0 },
    });

    await expect(buildSitemap()).rejects.toMatchObject({
      message: "Unauthorized",
      statusCode: 401,
    });
  });
});
