import type { ItemCustomization } from '../../../common/interfaces/customization.interface';
import { InvalidQuantityException } from '../../inventory/exceptions/inventory.exceptions';
import { Product } from '../../products/entities/product.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';
import {
  MAX_CUSTOMIZATION_JSON_BYTES,
  MAX_CART_ITEM_QUANTITY,
} from '../constants/cart.constants';
import {
  ExcessiveCartQuantityException,
  InvalidCartCustomizationException,
} from '../exceptions/cart.exceptions';
import { normalizeCustomization } from './cart-pricing.util';

const hasMeasurementValue = (measurements: ItemCustomization['measurements']) =>
  Boolean(
    measurements &&
    Object.values(measurements).some(
      (value) => typeof value === 'number' && value > 0,
    ),
  );

export const assertQuantityWithinBounds = (quantity: number): void => {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new InvalidQuantityException();
  }

  if (quantity > MAX_CART_ITEM_QUANTITY) {
    throw new ExcessiveCartQuantityException(MAX_CART_ITEM_QUANTITY);
  }
};

export const validateCustomizationPayload = (
  product: Product,
  customization?: ItemCustomization | null,
): ItemCustomization | null => {
  const normalized = normalizeCustomization(customization);

  if (!normalized) {
    if (product.requiresMeasurements) {
      throw new InvalidCartCustomizationException(
        'Body measurements are required for this product',
      );
    }

    return null;
  }

  const serialized = JSON.stringify(normalized);

  if (Buffer.byteLength(serialized, 'utf8') > MAX_CUSTOMIZATION_JSON_BYTES) {
    throw new InvalidCartCustomizationException(
      'Customization payload is too large',
    );
  }

  const hasCustomizationFields =
    Boolean(normalized.fabricChoice?.trim()) ||
    Boolean(normalized.embroideryText?.trim()) ||
    Boolean(normalized.embroideryColor?.trim()) ||
    Boolean(normalized.styleNotes?.trim()) ||
    Boolean(normalized.referenceImageUrls?.length) ||
    hasMeasurementValue(normalized.measurements);

  if (hasCustomizationFields && !product.isCustomizable) {
    throw new InvalidCartCustomizationException(
      'This product does not support customization',
    );
  }

  if (
    product.requiresMeasurements &&
    !hasMeasurementValue(normalized.measurements)
  ) {
    throw new InvalidCartCustomizationException(
      'Body measurements are required for this product',
    );
  }

  return normalized;
};

export const resolvePrimaryImageUrl = (product: Product): string | null => {
  const images = product.images ?? [];

  if (!images.length) {
    return null;
  }

  const sorted = [...images].sort(
    (left, right) => (left.position ?? 0) - (right.position ?? 0),
  );

  return sorted[0]?.url ?? null;
};

export const countActiveVariants = (product: Product): number =>
  (product.variants ?? []).filter((variant) => variant.isActive).length;

export const findVariantOnProduct = (
  product: Product,
  variantId: string,
): ProductVariant | null =>
  (product.variants ?? []).find((variant) => variant.id === variantId) ?? null;
