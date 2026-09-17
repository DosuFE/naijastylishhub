import type { CartItemResponse, CartResponse } from "@/types/cart";

export function cartHasPriceChanges(cart: CartResponse): boolean {
  return cart.items.some((item) => item.priceChanged);
}

export function maxAllowedQuantity(item: CartItemResponse): number {
  if (item.availableStock === null) {
    return 99;
  }

  return Math.max(0, item.availableStock);
}

export function canIncreaseQuantity(item: CartItemResponse): boolean {
  if (!item.inStock) {
    return false;
  }

  const max = maxAllowedQuantity(item);

  return item.quantity < max;
}
