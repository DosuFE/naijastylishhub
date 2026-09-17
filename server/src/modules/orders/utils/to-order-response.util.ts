import { PaymentStatus } from '../../../common/enums/payment.enum';
import { formatMoneyAmount } from '../../../common/utils/money.util';
import { Payment } from '../../payments/entities/payment.entity';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { OrderStatusHistory } from '../entities/order-status-history.entity';
import type {
  AdminOrderCustomerSummary,
  AdminOrderDetail,
  AdminOrderSummary,
  CustomerOrderDetail,
  CustomerOrderSummary,
  OrderItemResponse,
  OrderStatusHistoryEntry,
} from '../types/order-response.type';

const toIso = (value: Date | null | undefined): string | null =>
  value ? value.toISOString() : null;

export const resolvePrimaryPaymentStatus = (
  payments: Payment[] | undefined,
): PaymentStatus | null => {
  if (!payments?.length) {
    return null;
  }

  const sorted = [...payments].sort(
    (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
  );

  const successful = sorted.find(
    (payment) => payment.status === PaymentStatus.SUCCESSFUL,
  );

  return successful?.status ?? sorted[0]?.status ?? null;
};

export const resolvePrimaryPaymentReference = (
  payments: Payment[] | undefined,
): string | null => {
  if (!payments?.length) {
    return null;
  }

  const sorted = [...payments].sort(
    (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
  );

  const successful = sorted.find(
    (payment) => payment.status === PaymentStatus.SUCCESSFUL,
  );

  return successful?.reference ?? sorted[0]?.reference ?? null;
};

const toOrderItemResponse = (item: OrderItem): OrderItemResponse => ({
  productName: item.productName,
  productSlug: item.productSlug,
  productImageUrl: item.productImageUrl,
  sku: item.sku,
  variantSize: item.variantSize,
  variantColor: item.variantColor,
  quantity: item.quantity,
  unitPrice: formatMoneyAmount(item.unitPrice),
  lineTotal: formatMoneyAmount(item.lineTotal),
});

const toStatusHistoryEntry = (
  entry: OrderStatusHistory,
): OrderStatusHistoryEntry => ({
  fromStatus: entry.fromStatus,
  toStatus: entry.toStatus,
  note: entry.note,
  createdAt: entry.createdAt.toISOString(),
});

export const toCustomerOrderSummary = (
  order: Order,
  itemCount: number,
  paymentStatus: PaymentStatus | null,
): CustomerOrderSummary => ({
  orderNumber: order.orderNumber,
  status: order.status,
  paymentStatus,
  total: formatMoneyAmount(order.grandTotal),
  currency: order.currency,
  itemCount,
  createdAt: order.createdAt.toISOString(),
  updatedAt: order.updatedAt.toISOString(),
});

export const toCustomerOrderDetail = (
  order: Order,
  paymentStatus: PaymentStatus | null,
): CustomerOrderDetail => ({
  orderNumber: order.orderNumber,
  status: order.status,
  paymentStatus,
  subtotal: formatMoneyAmount(order.subtotal),
  shipping: formatMoneyAmount(order.shippingFee),
  total: formatMoneyAmount(order.grandTotal),
  currency: order.currency,
  createdAt: order.createdAt.toISOString(),
  updatedAt: order.updatedAt.toISOString(),
  paidAt: toIso(order.paidAt),
  processingAt: toIso(order.processingAt),
  shippedAt: toIso(order.shippedAt),
  deliveredAt: toIso(order.deliveredAt),
  shippingAddress: order.shippingAddress,
  items: (order.items ?? []).map(toOrderItemResponse),
  statusHistory: (order.statusHistory ?? [])
    .slice()
    .sort((left, right) => left.createdAt.getTime() - right.createdAt.getTime())
    .map(toStatusHistoryEntry),
});

export const toAdminOrderCustomerSummary = (
  user: Order['user'],
): AdminOrderCustomerSummary => ({
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  phone: user.phone,
});

export const toAdminOrderSummary = (
  order: Order,
  itemCount: number,
  paymentStatus: PaymentStatus | null,
): AdminOrderSummary => ({
  ...toCustomerOrderSummary(order, itemCount, paymentStatus),
  customer: toAdminOrderCustomerSummary(order.user),
});

export const toAdminOrderDetail = (
  order: Order,
  paymentStatus: PaymentStatus | null,
  paymentReference: string | null,
): AdminOrderDetail => ({
  ...toCustomerOrderDetail(order, paymentStatus),
  customer: toAdminOrderCustomerSummary(order.user),
  paymentReference,
  internalNote: order.internalNote,
});
