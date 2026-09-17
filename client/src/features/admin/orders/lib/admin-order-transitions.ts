import type { OrderStatus } from "@/types/order";

/** Mirrors server admin transition rules for MVP-4. */
export const ADMIN_NEXT_ORDER_STATUSES: Partial<
  Record<OrderStatus, readonly OrderStatus[]>
> = {
  paid: ["processing"],
  processing: ["shipped"],
  shipped: ["delivered"],
};

export function getAdminNextOrderStatuses(
  status: OrderStatus,
): readonly OrderStatus[] {
  return ADMIN_NEXT_ORDER_STATUSES[status] ?? [];
}
