import { ProductFulfilmentType } from '../../../common/enums/product.enum';
import { Product } from '../../products/entities/product.entity';
import { ProductVariant } from '../../products/entities/product-variant.entity';
import {
  computeLineTotal,
  computeSubtotal,
  hasPriceChanged,
  resolveUnitPrice,
} from './cart-pricing.util';

describe('cart-pricing.util', () => {
  const product = {
    basePrice: 20_000,
    discountPrice: 15_000,
    effectivePrice: 15_000,
  } as Product;

  const variant = {
    price: 18_000,
  } as ProductVariant;

  it('prefers variant price when present', () => {
    expect(resolveUnitPrice(product, variant)).toBe(18_000);
  });

  it('falls back to product effective price', () => {
    expect(resolveUnitPrice(product, null)).toBe(15_000);
  });

  it('detects price changes', () => {
    expect(hasPriceChanged(15_000, 18_000)).toBe(true);
    expect(hasPriceChanged(15_000, 15_000)).toBe(false);
  });

  it('computes line totals and subtotals', () => {
    expect(computeLineTotal(1500, 2)).toBe(3000);
    expect(
      computeSubtotal([
        { unitPrice: 1500, quantity: 2 },
        { unitPrice: 500, quantity: 1 },
      ]),
    ).toBe(3500);
  });
});

describe('cart-pricing inventory semantics', () => {
  it('does not imply reservation semantics in pricing helpers', () => {
    const product = {
      fulfilmentType: ProductFulfilmentType.READY_TO_WEAR,
      effectivePrice: 1000,
    } as Product;

    expect(resolveUnitPrice(product, null)).toBe(1000);
  });
});
