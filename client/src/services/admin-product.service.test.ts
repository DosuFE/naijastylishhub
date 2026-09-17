import { beforeEach, describe, expect, it, vi } from "vitest";

import { adminProductService } from "@/services/admin-product.service";

const apiRequest = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

describe("adminProductService", () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  it("lists admin products with query params", async () => {
    apiRequest.mockResolvedValue({ items: [], meta: { totalItems: 0 } });

    await adminProductService.listProducts({
      page: 1,
      limit: 20,
      search: "agbada",
      status: "draft",
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/admin/products",
      params: {
        page: 1,
        limit: 20,
        search: "agbada",
        status: "draft",
      },
    });
  });

  it("creates products with multipart form data", async () => {
    apiRequest.mockResolvedValue({ id: "prod-1" });

    await adminProductService.createProduct(
      {
        sellerUserId: "22222222-2222-2222-2222-222222222222",
        name: "Royal Blue Agbada",
        basePrice: 78000,
        categoryId: "11111111-1111-1111-1111-111111111111",
      },
      [],
    );

    const call = apiRequest.mock.calls[0]?.[0] as { data: FormData };
    expect(call.method).toBe("POST");
    expect(call.url).toBe("/admin/products");
    expect(call.data).toBeInstanceOf(FormData);
    expect(call.data.get("sellerUserId")).toBe(
      "22222222-2222-2222-2222-222222222222",
    );
  });

  it("calls publish and delete endpoints", async () => {
    apiRequest.mockResolvedValue(null);

    await adminProductService.publishProduct("prod-1");
    await adminProductService.deleteProduct("prod-1");

    expect(apiRequest).toHaveBeenNthCalledWith(1, {
      method: "POST",
      url: "/admin/products/prod-1/publish",
    });
    expect(apiRequest).toHaveBeenNthCalledWith(2, {
      method: "DELETE",
      url: "/admin/products/prod-1",
    });
  });
});
