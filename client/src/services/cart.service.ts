import { apiRequest } from "@/lib/api-client";
import type {
  AddCartItemInput,
  CartResponse,
  UpdateCartItemInput,
} from "@/types/cart";

export const cartService = {
  getCart(): Promise<CartResponse> {
    return apiRequest<CartResponse>({
      method: "GET",
      url: "/cart",
    });
  },

  addItem(input: AddCartItemInput): Promise<CartResponse> {
    return apiRequest<CartResponse>({
      method: "POST",
      url: "/cart/items",
      data: input,
    });
  },

  updateItem(itemId: string, input: UpdateCartItemInput): Promise<CartResponse> {
    return apiRequest<CartResponse>({
      method: "PATCH",
      url: `/cart/items/${itemId}`,
      data: input,
    });
  },

  removeItem(itemId: string): Promise<CartResponse> {
    return apiRequest<CartResponse>({
      method: "DELETE",
      url: `/cart/items/${itemId}`,
    });
  },

  clearCart(): Promise<CartResponse> {
    return apiRequest<CartResponse>({
      method: "DELETE",
      url: "/cart",
    });
  },

  mergeCart(): Promise<CartResponse> {
    return apiRequest<CartResponse>({
      method: "POST",
      url: "/cart/merge",
    });
  },
};
