import type { Currency } from "@/types/catalog";

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export interface CheckoutResult {
  orderNumber: string;
  paymentReference: string;
  status: OrderStatus;
  subtotal: string;
  shipping: string;
  total: string;
  currency: Currency;
}

export interface SubmitCheckoutInput {
  addressId: string;
  idempotencyKey?: string;
}
