import { apiRequest } from "@/lib/api-client";
import type {
  InitializePaymentInput,
  InitializePaymentResult,
  PaymentStatusResult,
} from "@/types/payment";

export const paymentService = {
  initializePayment(input: InitializePaymentInput): Promise<InitializePaymentResult> {
    return apiRequest<InitializePaymentResult>({
      method: "POST",
      url: "/payments/initialize",
      data: input,
    });
  },

  getPaymentStatus(reference: string): Promise<PaymentStatusResult> {
    return apiRequest<PaymentStatusResult>({
      method: "GET",
      url: `/payments/${encodeURIComponent(reference)}/status`,
    });
  },
};
