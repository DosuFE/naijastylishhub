import { beforeEach, describe, expect, it, vi } from "vitest";

import { cartService } from "@/services/cart.service";

const apiRequest = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

const sampleCart = {
  id: "cart-1",
  currency: "NGN",
  itemCount: 1,
  subtotal: 85000,
  items: [],
  isGuest: true,
  expiresAt: "2026-09-25T00:00:00.000Z",
};

describe("cartService", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    apiRequest.mockResolvedValue(sampleCart);
  });

  it("fetches the cart", async () => {
    await cartService.getCart();

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/cart",
    });
  });

  it("adds an item without client pricing fields", async () => {
    await cartService.addItem({
      productId: "prod-1",
      variantId: "var-1",
      quantity: 2,
      note: "Gift wrap",
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/cart/items",
      data: {
        productId: "prod-1",
        variantId: "var-1",
        quantity: 2,
        note: "Gift wrap",
      },
    });

    const payload = apiRequest.mock.calls[0]?.[0] as { data: Record<string, unknown> };
    expect(payload.data).not.toHaveProperty("unitPrice");
    expect(payload.data).not.toHaveProperty("lineTotal");
    expect(payload.data).not.toHaveProperty("subtotal");
    expect(payload.data).not.toHaveProperty("availableStock");
    expect(payload.data).not.toHaveProperty("inStock");
  });

  it("updates a cart item", async () => {
    await cartService.updateItem("item-1", { quantity: 3 });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "PATCH",
      url: "/cart/items/item-1",
      data: { quantity: 3 },
    });
  });

  it("removes a cart item", async () => {
    await cartService.removeItem("item-1");

    expect(apiRequest).toHaveBeenCalledWith({
      method: "DELETE",
      url: "/cart/items/item-1",
    });
  });

  it("clears the cart", async () => {
    await cartService.clearCart();

    expect(apiRequest).toHaveBeenCalledWith({
      method: "DELETE",
      url: "/cart",
    });
  });

  it("merges guest cart into authenticated user cart", async () => {
    await cartService.mergeCart();

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/cart/merge",
    });
  });

  it("propagates API errors from apiRequest", async () => {
    apiRequest.mockRejectedValueOnce(new Error("Insufficient stock"));

    await expect(
      cartService.addItem({ productId: "prod-1", quantity: 1 }),
    ).rejects.toThrow("Insufficient stock");
  });
});
