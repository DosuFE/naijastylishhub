import {
  computeLineTotal,
  computeSubtotal,
} from '../../cart/utils/cart-pricing.util';
import type {
  CheckoutTotals,
  ValidatedCheckoutLine,
} from '../types/checkout-response.type';

/** MVP shipping: flat zero until a shipping engine ships in a later phase. */
export const MVP_SHIPPING_FEE = 0;

export const buildCheckoutTotals = (
  lines: ValidatedCheckoutLine[],
): CheckoutTotals => {
  const subtotal = computeSubtotal(lines);
  const shipping = MVP_SHIPPING_FEE;
  const total = Number((subtotal + shipping).toFixed(2));

  return { subtotal, shipping, total };
};

export const formatMoneyAmount = (amount: number): string =>
  Number(amount).toFixed(2);

export { computeLineTotal };
