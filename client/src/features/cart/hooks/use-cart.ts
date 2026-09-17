"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryOptions,
} from "@tanstack/react-query";

import { queryKeys, STALE_TIME } from "@/lib/query-client";
import { cartService } from "@/services/cart.service";
import type {
  AddCartItemInput,
  CartResponse,
  UpdateCartItemInput,
} from "@/types/cart";

type UseCartOptions = {
  enabled?: boolean;
} & Pick<UseQueryOptions<CartResponse>, "refetchOnMount">;

export function useCart(options: UseCartOptions = {}) {
  const { enabled = false, refetchOnMount } = options;

  return useQuery({
    queryKey: queryKeys.cart,
    queryFn: cartService.getCart,
    staleTime: STALE_TIME.cart,
    enabled,
    refetchOnMount,
  });
}

/**
 * Header badge count. Hydrates from the server once when the TanStack Query
 * cart cache is empty (e.g. browser refresh with an existing guest cookie).
 * Skips network when cache already holds cart data from a mutation or /cart.
 */
export function useCartItemCount(): number {
  const queryClient = useQueryClient();
  const cachedCart = queryClient.getQueryData<CartResponse>(queryKeys.cart);
  const shouldHydrate = cachedCart === undefined;

  const { data } = useCart({ enabled: shouldHydrate });

  return (data ?? cachedCart)?.itemCount ?? 0;
}

function useCartMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<CartResponse>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    retry: false,
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
  });
}

export function useAddToCart() {
  return useCartMutation((input: AddCartItemInput) => cartService.addItem(input));
}

export function useUpdateCartItem() {
  return useCartMutation(
    ({ itemId, input }: { itemId: string; input: UpdateCartItemInput }) =>
      cartService.updateItem(itemId, input),
  );
}

export function useRemoveCartItem() {
  return useCartMutation((itemId: string) => cartService.removeItem(itemId));
}

export function useClearCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => cartService.clearCart(),
    retry: false,
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
  });
}

export function useMergeCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => cartService.mergeCart(),
    retry: false,
    onSuccess: (cart) => {
      queryClient.setQueryData(queryKeys.cart, cart);
    },
  });
}
