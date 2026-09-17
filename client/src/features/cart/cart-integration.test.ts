import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";

import { syncCartAfterAuth } from "@/features/cart/lib/sync-cart-after-auth";
import { queryKeys } from "@/lib/query-client";
import { cartService } from "@/services/cart.service";
import type { CartResponse } from "@/types/cart";

vi.mock("@/services/cart.service", () => ({
  cartService: {
    mergeCart: vi.fn(),
    addItem: vi.fn(),
  },
}));

const guestCart: CartResponse = {
  id: "guest-cart",
  currency: "NGN",
  itemCount: 1,
  subtotal: 85000,
  isGuest: true,
  expiresAt: "2026-09-25T00:00:00.000Z",
  items: [
    {
      id: "item-1",
      productId: "prod-1",
      variantId: null,
      quantity: 1,
      unitPrice: 85000,
      currentUnitPrice: 85000,
      priceChanged: false,
      lineTotal: 85000,
      customization: null,
      note: null,
      product: {
        id: "prod-1",
        name: "Agbada",
        slug: "agbada",
        imageUrl: null,
        fulfilmentType: "made_to_order",
      },
      variant: null,
      availableStock: null,
      inStock: true,
    },
  ],
};

describe("cart integration flow", () => {
  it("updates shared cache after add and merge lifecycle", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    vi.mocked(cartService.addItem).mockResolvedValue(guestCart);
    vi.mocked(cartService.mergeCart).mockResolvedValue({
      ...guestCart,
      isGuest: false,
      expiresAt: null,
    });

    const added = await cartService.addItem({
      productId: "prod-1",
      quantity: 1,
    });
    queryClient.setQueryData(queryKeys.cart, added);

    expect(queryClient.getQueryData<CartResponse>(queryKeys.cart)?.itemCount).toBe(1);

    const merged = await syncCartAfterAuth(queryClient);

    expect(merged.ok).toBe(true);
    expect(queryClient.getQueryData<CartResponse>(queryKeys.cart)?.isGuest).toBe(false);
  });
});
