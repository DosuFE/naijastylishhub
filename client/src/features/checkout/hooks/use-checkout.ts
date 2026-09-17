"use client";

import { useMutation } from "@tanstack/react-query";

import { checkoutService } from "@/services/checkout.service";
import type { SubmitCheckoutInput } from "@/types/checkout";

export function useSubmitCheckout() {
  return useMutation({
    mutationFn: (input: SubmitCheckoutInput) => checkoutService.submitCheckout(input),
  });
}
