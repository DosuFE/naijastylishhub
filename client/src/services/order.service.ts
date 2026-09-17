import { apiRequest } from "@/lib/api-client";
import type {
  AdminOrderDetail,
  AdminOrderListResult,
  OrderDetail,
  OrderListQuery,
  OrderListResult,
  UpdateOrderStatusInput,
} from "@/types/order";

export const orderService = {
  listOrders(query: OrderListQuery = {}): Promise<OrderListResult> {
    return apiRequest<OrderListResult>({
      method: "GET",
      url: "/orders",
      params: query,
    });
  },

  getOrder(orderNumber: string): Promise<OrderDetail> {
    return apiRequest<OrderDetail>({
      method: "GET",
      url: `/orders/${orderNumber}`,
    });
  },
};

export const adminOrderService = {
  listOrders(query: OrderListQuery = {}): Promise<AdminOrderListResult> {
    return apiRequest<AdminOrderListResult>({
      method: "GET",
      url: "/admin/orders",
      params: query,
    });
  },

  getOrder(orderNumber: string): Promise<AdminOrderDetail> {
    return apiRequest<AdminOrderDetail>({
      method: "GET",
      url: `/admin/orders/${orderNumber}`,
    });
  },

  updateOrderStatus(
    orderNumber: string,
    input: UpdateOrderStatusInput,
  ): Promise<AdminOrderDetail> {
    return apiRequest<AdminOrderDetail>({
      method: "PATCH",
      url: `/admin/orders/${orderNumber}/status`,
      data: input,
    });
  },
};
