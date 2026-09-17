import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-client";
import { cartService } from "@/services/cart.service";
import type { CartResponse } from "@/types/cart";

export type CartSyncNotice = {
  message: string;
};

export type CartSyncResult =
  | { ok: true; cart: CartResponse }
  | { ok: false; error: unknown };

export const CART_SYNC_FAILURE_MESSAGE =
  "Your account was signed in successfully, but we couldn't sync your guest cart.";

export function clearCartSyncNotice(queryClient: QueryClient): void {
  queryClient.removeQueries({ queryKey: queryKeys.cartSyncNotice });
}

/**
 * Merges a guest cart into the authenticated user cart after sign-in.
 * Authentication must already be established before calling this helper.
 */
export async function syncCartAfterAuth(
  queryClient: QueryClient,
): Promise<CartSyncResult> {
  try {
    const cart = await cartService.mergeCart();
    queryClient.setQueryData(queryKeys.cart, cart);
    clearCartSyncNotice(queryClient);

    return { ok: true, cart };
  } catch (error) {
    queryClient.setQueryData<CartSyncNotice>(queryKeys.cartSyncNotice, {
      message: CART_SYNC_FAILURE_MESSAGE,
    });

    return { ok: false, error };
  }
}
