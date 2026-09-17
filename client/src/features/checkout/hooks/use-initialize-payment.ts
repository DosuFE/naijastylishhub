"use client";

import { useMutation } from "@tanstack/react-query";

import { paymentService } from "@/services/payment.service";
import type { InitializePaymentInput } from "@/types/payment";

export function useInitializePayment() {
  return useMutation({
    mutationFn: (input: InitializePaymentInput) =>
      paymentService.initializePayment(input),
  });
}
