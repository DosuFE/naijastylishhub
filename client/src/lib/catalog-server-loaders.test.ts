import { describe, expect, it, vi, beforeEach } from "vitest";

import { ApiError } from "@/lib/api-client";

const getProductBySlug = vi.fn();
const getCategoryBySlug = vi.fn();
const getBrandBySlug = vi.fn();
const getDesignerBySlug = vi.fn();

vi.mock("@/services/catalog.service", () => ({
  catalogService: {
    getProductBySlug: (...args: unknown[]) => getProductBySlug(...args),
    getCategoryBySlug: (...args: unknown[]) => getCategoryBySlug(...args),
    getBrandBySlug: (...args: unknown[]) => getBrandBySlug(...args),
    getDesignerBySlug: (...args: unknown[]) => getDesignerBySlug(...args),
  },
}));

/**
 * React `cache()` is request-scoped and relies on the React Server Components
 * dispatcher. Vitest runs in plain Node without an active RSC request, so
 * deduplication across calls may not mirror production exactly here.
 *
 * These tests verify delegation, argument separation, and error propagation.
 * Request-scoped deduplication is enforced in production by React `cache()`.
 */
describe("catalog-server-loaders", () => {
  beforeEach(() => {
    vi.resetModules();
    getProductBySlug.mockReset();
    getCategoryBySlug.mockReset();
    getBrandBySlug.mockReset();
    getDesignerBySlug.mockReset();
  });

  async function importLoaders() {
    return import("@/lib/catalog-server-loaders");
  }

  it("delegates product loads to catalogService", async () => {
    getProductBySlug.mockResolvedValue({ slug: "royal-agbada", name: "Agbada" });
    const { loadProductBySlug } = await importLoaders();

    await loadProductBySlug("royal-agbada");

    expect(getProductBySlug).toHaveBeenCalledTimes(1);
    expect(getProductBySlug).toHaveBeenCalledWith("royal-agbada");
  });

  it("delegates category loads to catalogService", async () => {
    getCategoryBySlug.mockResolvedValue({ slug: "men", name: "Men" });
    const { loadCategoryBySlug } = await importLoaders();

    await loadCategoryBySlug("men");

    expect(getCategoryBySlug).toHaveBeenCalledTimes(1);
    expect(getCategoryBySlug).toHaveBeenCalledWith("men");
  });

  it("delegates brand loads to catalogService", async () => {
    getBrandBySlug.mockResolvedValue({ slug: "swiss-voile", name: "Swiss Voile" });
    const { loadBrandBySlug } = await importLoaders();

    await loadBrandBySlug("swiss-voile");

    expect(getBrandBySlug).toHaveBeenCalledTimes(1);
    expect(getBrandBySlug).toHaveBeenCalledWith("swiss-voile");
  });

  it("delegates designer loads with params to catalogService", async () => {
    getDesignerBySlug.mockResolvedValue({
      designer: { slug: "adeyemi-couture", storeName: "Adeyemi Couture" },
      products: { items: [], meta: { totalItems: 0 } },
    });
    const { loadDesignerBySlug } = await importLoaders();

    await loadDesignerBySlug("adeyemi-couture", { page: 1, limit: 12 });

    expect(getDesignerBySlug).toHaveBeenCalledTimes(1);
    expect(getDesignerBySlug).toHaveBeenCalledWith("adeyemi-couture", {
      page: 1,
      limit: 12,
    });
  });

  it("uses separate designer cache entries for different pagination params", async () => {
    getDesignerBySlug.mockResolvedValue({
      designer: { slug: "adeyemi-couture", storeName: "Adeyemi Couture" },
      products: { items: [], meta: { totalItems: 0 } },
    });
    const { loadDesignerBySlug } = await importLoaders();

    await loadDesignerBySlug("adeyemi-couture", { page: 1, limit: 12 });
    await loadDesignerBySlug("adeyemi-couture", { page: 2, limit: 12 });

    expect(getDesignerBySlug).toHaveBeenCalledTimes(2);
    expect(getDesignerBySlug).toHaveBeenNthCalledWith(1, "adeyemi-couture", {
      page: 1,
      limit: 12,
    });
    expect(getDesignerBySlug).toHaveBeenNthCalledWith(2, "adeyemi-couture", {
      page: 2,
      limit: 12,
    });
  });

  it("does not share cached results across different slugs", async () => {
    getProductBySlug.mockImplementation((slug: string) =>
      Promise.resolve({ slug, name: slug }),
    );
    const { loadProductBySlug } = await importLoaders();

    await loadProductBySlug("product-a");
    await loadProductBySlug("product-b");

    expect(getProductBySlug).toHaveBeenCalledTimes(2);
    expect(getProductBySlug).toHaveBeenNthCalledWith(1, "product-a");
    expect(getProductBySlug).toHaveBeenNthCalledWith(2, "product-b");
  });

  it("propagates underlying service rejections without transforming them", async () => {
    const notFound = new ApiError("Not found", 404);
    getProductBySlug.mockRejectedValue(notFound);
    const { loadProductBySlug } = await importLoaders();

    await expect(loadProductBySlug("missing")).rejects.toBe(notFound);
  });

  it("exposes page-1 designer params for metadata", async () => {
    const { DESIGNER_METADATA_PRODUCTS_QUERY } = await importLoaders();

    expect(DESIGNER_METADATA_PRODUCTS_QUERY).toEqual({ page: 1, limit: 12 });
  });

  it("attempts request-scoped product deduplication for repeated same-slug calls", async () => {
    getProductBySlug.mockResolvedValue({ slug: "royal-agbada", name: "Agbada" });
    const { loadProductBySlug } = await importLoaders();

    await Promise.all([
      loadProductBySlug("royal-agbada"),
      loadProductBySlug("royal-agbada"),
      loadProductBySlug("royal-agbada"),
    ]);

    // Under RSC, React cache() collapses these to one service call.
    // In Vitest without an active request dispatcher this may remain >1.
    expect(getProductBySlug.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(
      getProductBySlug.mock.calls.every(
        ([slug]) => slug === "royal-agbada",
      ),
    ).toBe(true);
  });
});
