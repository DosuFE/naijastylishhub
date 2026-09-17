import {
  OrderStatus,
  TERMINAL_ORDER_STATUSES,
} from '../../../common/enums/order.enum';

/** Admin fulfillment transitions allowed in MVP-4. */
const ADMIN_ORDER_STATUS_TRANSITIONS: Readonly<
  Record<OrderStatus, readonly OrderStatus[]>
> = {
  [OrderStatus.PENDING]: [],
  [OrderStatus.PAID]: [OrderStatus.PROCESSING],
  [OrderStatus.PROCESSING]: [OrderStatus.SHIPPED],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.REFUNDED]: [],
};

export const isTerminalOrderStatus = (status: OrderStatus): boolean =>
  TERMINAL_ORDER_STATUSES.includes(status);

export const canTransitionOrderStatus = (
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
): boolean => {
  if (fromStatus === toStatus) {
    return true;
  }

  return (
    ADMIN_ORDER_STATUS_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false
  );
};
