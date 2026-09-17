import { buildCheckoutTotals, formatMoneyAmount } from './checkout-totals.util';
import type { ValidatedCheckoutLine } from '../types/checkout-response.type';

describe('checkout-totals.util', () => {
  const lines: ValidatedCheckoutLine[] = [
    {
      productId: 'p1',
      variantId: 'v1',
      quantity: 2,
      unitPrice: 5000,
      lineTotal: 10000,
      productName: 'Item A',
      productSlug: 'item-a',
      productImageUrl: null,
      sku: null,
      variantSize: 'M',
      variantColor: 'Blue',
      designerId: null,
      customization: null,
    },
    {
      productId: 'p2',
      variantId: 'v2',
      quantity: 1,
      unitPrice: 2500.5,
      lineTotal: 2500.5,
      productName: 'Item B',
      productSlug: 'item-b',
      productImageUrl: null,
      sku: null,
      variantSize: null,
      variantColor: null,
      designerId: null,
      customization: null,
    },
  ];

  it('calculates subtotal and total on the server', () => {
    const totals = buildCheckoutTotals(lines);

    expect(totals.subtotal).toBe(12500.5);
    expect(totals.shipping).toBe(0);
    expect(totals.total).toBe(12500.5);
  });

  it('formats money amounts as fixed decimals', () => {
    expect(formatMoneyAmount(12500.5)).toBe('12500.50');
  });
});
