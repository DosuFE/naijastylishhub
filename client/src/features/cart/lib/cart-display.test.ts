import { describe, expect, it } from "vitest";

import {
  canIncreaseQuantity,
  cartHasPriceChanges,
  maxAllowedQuantity,
} from "@/features/cart/lib/cart-display";
import type { CartItemResponse } from "@/types/cart";

function makeItem(
  overrides: Partial<CartItemResponse> = {},
): CartItemResponse {
  return {
    id: "item-1",
    productId: "prod-1",
    variantId: null,
    quantity: 1,
    unitPrice: 85000,
    currentUnitPrice: 90000,
    priceChanged: true,
    lineTotal: 85000,
    customization: null,
    note: null,
    product: {
      id: "prod-1",
      name: "Agbada",
      slug: "agbada",
      imageUrl: null,
      fulfilmentType: "ready_to_wear",
    },
    variant: null,
    availableStock: 3,
    inStock: true,
    ...overrides,
  };
}

describe("cart display helpers", () => {
  it("detects cart-wide price changes", () => {
    expect(cartHasPriceChanges({ items: [makeItem()] } as never)).toBe(true);
    expect(
      cartHasPriceChanges({
        items: [makeItem({ priceChanged: false })],
      } as never),
    ).toBe(false);
  });

  it("respects server availableStock for quantity increases", () => {
    const item = makeItem({ quantity: 3, availableStock: 3 });

    expect(maxAllowedQuantity(item)).toBe(3);
    expect(canIncreaseQuantity(item)).toBe(false);
  });

  it("allows increases for unconstrained fulfilment types", () => {
    const item = makeItem({
      availableStock: null,
      product: {
        id: "prod-1",
        name: "Bespoke",
        slug: "bespoke",
        imageUrl: null,
        fulfilmentType: "custom_design",
      },
    });

    expect(canIncreaseQuantity(item)).toBe(true);
  });

  it("blocks increases when out of stock", () => {
    const item = makeItem({ inStock: false, availableStock: 0 });

    expect(canIncreaseQuantity(item)).toBe(false);
  });
});
