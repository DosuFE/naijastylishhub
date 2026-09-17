import type { PaginatedData, PaginationQuery } from "./api";

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "successful"
  | "failed"
  | "abandoned"
  | "refunded"
  | "partially_refunded";

export interface OrderListQuery extends PaginationQuery {
  status?: OrderStatus;
}

export interface OrderStatusHistoryEntry {
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  note: string | null;
  createdAt: string;
}

export interface OrderItem {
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

export interface AddressSnapshot {
  recipientName: string;
  phone: string;
  alternatePhone?: string | null;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode?: string | null;
  country: string;
  landmark?: string | null;
  deliveryInstructions?: string | null;
}

export interface OrderSummary {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus | null;
  total: string;
  currency: string;
  itemCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrderDetail extends OrderSummary {
  subtotal: string;
  shipping: string;
  paidAt: string | null;
  processingAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  shippingAddress: AddressSnapshot;
  items: OrderItem[];
  statusHistory: OrderStatusHistoryEntry[];
}

export interface AdminOrderCustomer {
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
}

export interface AdminOrderSummary extends OrderSummary {
  customer: AdminOrderCustomer;
}

export interface AdminOrderDetail extends OrderDetail {
  customer: AdminOrderCustomer;
  paymentReference: string | null;
  internalNote: string | null;
}

export type OrderListResult = PaginatedData<OrderSummary>;
export type AdminOrderListResult = PaginatedData<AdminOrderSummary>;

export interface UpdateOrderStatusInput {
  status: OrderStatus;
  note?: string;
}
