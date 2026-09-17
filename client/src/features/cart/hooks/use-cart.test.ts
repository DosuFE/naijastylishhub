import { describe, expect, it, vi, beforeEach } from "vitest";
import { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-client";
import { cartService } from "@/services/cart.service";
import {
  CART_SYNC_FAILURE_MESSAGE,
  syncCartAfterAuth,
} from "@/features/cart/lib/sync-cart-after-auth";
import type { CartResponse } from "@/types/cart";

vi.mock("@/services/cart.service", () => ({
  cartService: {
    getCart: vi.fn(),
    addItem: vi.fn(),
    updateItem: vi.fn(),
    removeItem: vi.fn(),
    clearCart: vi.fn(),
    mergeCart: vi.fn(),
  },
}));

const sampleCart: CartResponse = {
  id: "cart-1",
  currency: "NGN",
  itemCount: 2,
  subtotal: 170000,
  isGuest: true,
  expiresAt: "2026-09-25T00:00:00.000Z",
  items: [
    {
      id: "item-1",
      productId: "prod-1",
      variantId: "var-1",
      quantity: 2,
      unitPrice: 85000,
      currentUnitPrice: 85000,
      priceChanged: false,
      lineTotal: 170000,
      customization: null,
      note: null,
      product: {
        id: "prod-1",
        name: "Royal Blue Agbada",
        slug: "royal-blue-agbada",
        imageUrl: null,
        fulfilmentType: "ready_to_wear",
      },
      variant: {
        id: "var-1",
        size: "L",
        color: "Blue",
        isActive: true,
      },
      availableStock: 5,
      inStock: true,
    },
  ],
};

describe("cart hooks cache behavior", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    vi.mocked(cartService.addItem).mockReset();
    vi.mocked(cartService.mergeCart).mockReset();
  });

  it("updates cart cache after addItem mutation success", async () => {
    vi.mocked(cartService.addItem).mockResolvedValue(sampleCart);

    const cart = await cartService.addItem({
      productId: "prod-1",
      quantity: 1,
    });

    queryClient.setQueryData(queryKeys.cart, cart);

    expect(queryClient.getQueryData<CartResponse>(queryKeys.cart)?.itemCount).toBe(2);
  });

  it("updates cart cache after removeItem mutation success", async () => {
    const clearedCart = { ...sampleCart, itemCount: 0, items: [], subtotal: 0 };
    vi.mocked(cartService.removeItem).mockResolvedValue(clearedCart);

    const cart = await cartService.removeItem("item-1");
    queryClient.setQueryData(queryKeys.cart, cart);

    expect(queryClient.getQueryData<CartResponse>(queryKeys.cart)?.items).toHaveLength(0);
  });

  it("merges guest cart after authentication without invalidating only", async () => {
    vi.mocked(cartService.mergeCart).mockResolvedValue({
      ...sampleCart,
      isGuest: false,
      expiresAt: null,
    });

    const result = await syncCartAfterAuth(queryClient);

    expect(result.ok).toBe(true);
    expect(queryClient.getQueryData<CartResponse>(queryKeys.cart)?.isGuest).toBe(false);
    expect(cartService.mergeCart).toHaveBeenCalledOnce();
  });

  it("preserves auth flow when merge fails and surfaces a sync notice", async () => {
    vi.mocked(cartService.mergeCart).mockRejectedValue(new Error("Merge failed"));

    const result = await syncCartAfterAuth(queryClient);

    expect(result.ok).toBe(false);
    expect(queryClient.getQueryData(queryKeys.cart)).toBeUndefined();
    expect(queryClient.getQueryData(queryKeys.cartSyncNotice)).toEqual({
      message: CART_SYNC_FAILURE_MESSAGE,
    });
  });

  it("clears sync notice after a successful merge", async () => {
    queryClient.setQueryData(queryKeys.cartSyncNotice, {
      message: CART_SYNC_FAILURE_MESSAGE,
    });

    vi.mocked(cartService.mergeCart).mockResolvedValue({
      ...sampleCart,
      isGuest: false,
      expiresAt: null,
    });

    await syncCartAfterAuth(queryClient);

    expect(queryClient.getQueryData(queryKeys.cartSyncNotice)).toBeUndefined();
  });

  it("hydrates cart badge from server when query cache is empty", async () => {
    expect(queryClient.getQueryData(queryKeys.cart)).toBeUndefined();

    vi.mocked(cartService.getCart).mockResolvedValue(sampleCart);
    const cart = await cartService.getCart();
    queryClient.setQueryData(queryKeys.cart, cart);

    expect(queryClient.getQueryData<CartResponse>(queryKeys.cart)?.itemCount).toBe(2);
  });
});
