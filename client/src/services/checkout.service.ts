import { apiRequest } from "@/lib/api-client";
import type { CheckoutResult, SubmitCheckoutInput } from "@/types/checkout";

export const checkoutService = {
  submitCheckout(input: SubmitCheckoutInput): Promise<CheckoutResult> {
    const headers: Record<string, string> = {};

    if (input.idempotencyKey) {
      headers["Idempotency-Key"] = input.idempotencyKey;
    }

    return apiRequest<CheckoutResult>({
      method: "POST",
      url: "/checkout",
      data: { addressId: input.addressId },
      headers,
    });
  },
};
