import { OrderStatus } from '../../../common/enums/order.enum';
import { Currency } from '../../../common/enums/payment.enum';

export interface CheckoutResponse {
  orderNumber: string;
  paymentReference: string;
  status: OrderStatus;
  subtotal: string;
  shipping: string;
  total: string;
  currency: Currency;
}

export interface ValidatedCheckoutLine {
  productId: string;
  variantId: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  productName: string;
  productSlug: string;
  productImageUrl: string | null;
  sku: string | null;
  variantSize: string | null;
  variantColor: string | null;
  designerId: string | null;
  customization:
    | import('../../../common/interfaces/customization.interface').ItemCustomization
    | null;
}

export interface CheckoutTotals {
  subtotal: number;
  shipping: number;
  total: number;
}
