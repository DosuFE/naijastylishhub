import { beforeEach, describe, expect, it, vi } from "vitest";

import { catalogService } from "@/services/catalog.service";

const apiRequest = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

describe("catalogService", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    apiRequest.mockResolvedValue({ items: [], meta: { totalItems: 0 } });
  });

  it("calls public category endpoints without auth-specific configuration", async () => {
    await catalogService.getCategories();

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/categories",
    });
  });

  it("serializes product filters and encodes slug paths", async () => {
    await catalogService.getProducts({
      page: 1,
      limit: 20,
      category: "men",
      inStockOnly: true,
      sortBy: "createdAt",
      sortOrder: "DESC",
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/products?category=men&inStockOnly=true&limit=20&page=1&sortBy=createdAt&sortOrder=DESC",
    });

    await catalogService.getProductBySlug("royal/agbada");

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/products/royal%2Fagbada",
    });
  });

  it("requests designer detail with nested product pagination params", async () => {
    await catalogService.getDesignerBySlug("adeyemi-couture", {
      page: 2,
      limit: 12,
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/designers/adeyemi-couture?limit=12&page=2",
    });
  });

  it("propagates API errors from apiRequest", async () => {
    apiRequest.mockRejectedValueOnce(new Error("Product not found"));

    await expect(catalogService.getProductBySlug("missing")).rejects.toThrow(
      "Product not found",
    );
  });
});
