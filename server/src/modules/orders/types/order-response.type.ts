import { OrderStatus } from '../../../common/enums/order.enum';
import { Currency, PaymentStatus } from '../../../common/enums/payment.enum';
import type { AddressSnapshot } from '../entities/order.entity';

export interface OrderStatusHistoryEntry {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  createdAt: string;
}

export interface OrderItemResponse {
  productName: string;
  productSlug: string | null;
  productImageUrl: string | null;
  sku: string | null;
  variantSize: string | null;
  variantColor: string | null;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
}

export interface CustomerOrderSummary {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus | null;
  total: string;
  currency: Currency;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerOrderDetail {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus | null;
  subtotal: string;
  shipping: string;
  total: string;
  currency: Currency;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  processingAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  shippingAddress: AddressSnapshot;
  items: OrderItemResponse[];
  statusHistory: OrderStatusHistoryEntry[];
}

export interface AdminOrderCustomerSummary {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
}

export interface AdminOrderSummary extends CustomerOrderSummary {
  customer: AdminOrderCustomerSummary;
}

export interface AdminOrderDetail extends CustomerOrderDetail {
  customer: AdminOrderCustomerSummary;
  paymentReference: string | null;
  internalNote: string | null;
}
