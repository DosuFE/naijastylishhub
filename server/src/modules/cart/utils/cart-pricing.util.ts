import type { ItemCustomization } from '../../../common/interfaces/customization.interface';
import { Product } from '../../products/entities/product.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';

export const resolveUnitPrice = (
  product: Product,
  variant: ProductVariant | null,
): number => {
  if (variant?.price !== null && variant?.price !== undefined) {
    return Number(variant.price);
  }

  return product.effectivePrice;
};

export const hasPriceChanged = (
  storedUnitPrice: number,
  currentUnitPrice: number,
): boolean => Number(storedUnitPrice) !== Number(currentUnitPrice);

export const computeLineTotal = (unitPrice: number, quantity: number): number =>
  Number((Number(unitPrice) * quantity).toFixed(2));

export const computeSubtotal = (
  items: Array<{ unitPrice: number; quantity: number }>,
): number =>
  Number(
    items
      .reduce((sum, item) => sum + Number(item.unitPrice) * item.quantity, 0)
      .toFixed(2),
  );

export const normalizeCustomization = (
  customization?: ItemCustomization | null,
): ItemCustomization | null => {
  if (!customization) {
    return null;
  }

  const entries = Object.entries(customization).filter(([, value]) => {
    if (value === undefined || value === null) {
      return false;
    }

    if (Array.isArray(value)) {
      return value.length > 0;
    }

    if (typeof value === 'object') {
      return Object.values(value as Record<string, unknown>).some(
        (nested) => nested !== undefined && nested !== null,
      );
    }

    return String(value).trim().length > 0;
  });

  if (!entries.length) {
    return null;
  }

  return Object.fromEntries(entries);
};
