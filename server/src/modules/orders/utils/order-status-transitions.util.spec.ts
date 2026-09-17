import { OrderStatus } from '../../../common/enums/order.enum';
import {
  canTransitionOrderStatus,
  isTerminalOrderStatus,
} from './order-status-transitions.util';

describe('order-status-transitions.util', () => {
  it('allows fulfillment transitions', () => {
    expect(
      canTransitionOrderStatus(OrderStatus.PROCESSING, OrderStatus.SHIPPED),
    ).toBe(true);
    expect(
      canTransitionOrderStatus(OrderStatus.SHIPPED, OrderStatus.DELIVERED),
    ).toBe(true);
    expect(
      canTransitionOrderStatus(OrderStatus.PAID, OrderStatus.PROCESSING),
    ).toBe(true);
  });

  it('rejects invalid transitions', () => {
    expect(
      canTransitionOrderStatus(OrderStatus.PENDING, OrderStatus.SHIPPED),
    ).toBe(false);
    expect(
      canTransitionOrderStatus(OrderStatus.PROCESSING, OrderStatus.PENDING),
    ).toBe(false);
    expect(
      canTransitionOrderStatus(OrderStatus.DELIVERED, OrderStatus.SHIPPED),
    ).toBe(false);
  });

  it('treats same-status updates as safe no-ops', () => {
    expect(
      canTransitionOrderStatus(OrderStatus.PROCESSING, OrderStatus.PROCESSING),
    ).toBe(true);
  });

  it('marks terminal statuses', () => {
    expect(isTerminalOrderStatus(OrderStatus.DELIVERED)).toBe(true);
    expect(isTerminalOrderStatus(OrderStatus.PROCESSING)).toBe(false);
  });
});
