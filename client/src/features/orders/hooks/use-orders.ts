import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys, STALE_TIME } from "@/lib/query-client";
import { adminOrderService, orderService } from "@/services/order.service";
import type { OrderListQuery, UpdateOrderStatusInput } from "@/types/order";

export function useOrders(query: OrderListQuery = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.list(query),
    queryFn: () => orderService.listOrders(query),
    staleTime: STALE_TIME.orders,
    enabled,
  });
}

export function useOrder(orderNumber: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.detail(orderNumber),
    queryFn: () => orderService.getOrder(orderNumber),
    staleTime: STALE_TIME.orders,
    enabled: enabled && Boolean(orderNumber),
  });
}

export function useAdminOrders(query: OrderListQuery = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminOrders.list(query),
    queryFn: () => adminOrderService.listOrders(query),
    staleTime: STALE_TIME.orders,
    enabled,
  });
}

export function useAdminOrder(orderNumber: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.adminOrders.detail(orderNumber),
    queryFn: () => adminOrderService.getOrder(orderNumber),
    staleTime: STALE_TIME.orders,
    enabled: enabled && Boolean(orderNumber),
  });
}

export function useUpdateAdminOrderStatus(orderNumber: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateOrderStatusInput) =>
      adminOrderService.updateOrderStatus(orderNumber, input),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.adminOrders.detail(orderNumber), data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.adminOrders.all });
    },
  });
}
