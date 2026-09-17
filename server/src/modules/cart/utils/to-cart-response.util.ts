import { Cart } from '../entities/cart.entity';
import { CartItem } from '../entities/cart-item.entity';
import {
  computeLineTotal,
  computeSubtotal,
  hasPriceChanged,
  resolveUnitPrice,
} from './cart-pricing.util';
import {
  countActiveVariants,
  resolvePrimaryImageUrl,
} from './cart-validation.util';
import type {
  CartItemResponse,
  CartResponse,
} from '../types/cart-response.type';
import { isInventoryConstrained } from '../../inventory/utils/inventory.util';

export const toCartItemResponse = (item: CartItem): CartItemResponse => {
  const product = item.product;
  const variant = item.variant;
  const currentUnitPrice = resolveUnitPrice(product, variant);
  const inventoryConstrained = isInventoryConstrained(product.fulfilmentType);
  const availableStock = inventoryConstrained
    ? variant
      ? variant.availableStock
      : product.availableStock
    : null;

  return {
    id: item.id,
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    unitPrice: Number(item.unitPrice),
    currentUnitPrice,
    priceChanged: hasPriceChanged(item.unitPrice, currentUnitPrice),
    lineTotal: computeLineTotal(item.unitPrice, item.quantity),
    customization: item.customization,
    note: item.note,
    product: {
      id: product.id,
      name: product.name,
      slug: product.slug,
      imageUrl: resolvePrimaryImageUrl(product),
      fulfilmentType: product.fulfilmentType,
    },
    variant: variant
      ? {
          id: variant.id,
          size: variant.size,
          color: variant.color,
          isActive: variant.isActive,
        }
      : null,
    availableStock,
    inStock:
      !inventoryConstrained ||
      (availableStock !== null && availableStock >= item.quantity),
  };
};

export const toCartResponse = (cart: Cart): CartResponse => {
  const items = (cart.items ?? []).map(toCartItemResponse);

  return {
    id: cart.id,
    currency: cart.currency,
    itemCount: items.reduce((count, item) => count + item.quantity, 0),
    subtotal: computeSubtotal(items),
    items,
    isGuest: cart.userId === null,
    expiresAt: cart.expiresAt ? cart.expiresAt.toISOString() : null,
  };
};

export const isGuestCartExpired = (cart: Cart, now = new Date()): boolean =>
  cart.expiresAt != null && cart.expiresAt.getTime() <= now.getTime();

export const productRequiresVariantSelection = (item: CartItem): boolean => {
  const product = item.product;

  return (
    isInventoryConstrained(product.fulfilmentType) &&
    countActiveVariants(product) > 0 &&
    item.variantId === null
  );
};
