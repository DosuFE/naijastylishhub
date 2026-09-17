import { beforeEach, describe, expect, it, vi } from "vitest";

import { checkoutService } from "@/services/checkout.service";

const apiRequest = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

describe("checkoutService.submitCheckout", () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  it("posts addressId to the checkout endpoint", async () => {
    apiRequest.mockResolvedValue({
      orderNumber: "NSH-TEST1234",
      paymentReference: "NSHPAY-TEST1234",
      status: "pending",
      subtotal: "15000.00",
      shipping: "0.00",
      total: "15000.00",
      currency: "NGN",
    });

    await checkoutService.submitCheckout({
      addressId: "22222222-2222-4222-8222-222222222222",
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/checkout",
      data: { addressId: "22222222-2222-4222-8222-222222222222" },
      headers: {},
    });
  });

  it("forwards the idempotency key header when provided", async () => {
    apiRequest.mockResolvedValue({
      orderNumber: "NSH-TEST1234",
      paymentReference: "NSHPAY-TEST1234",
      status: "pending",
      subtotal: "15000.00",
      shipping: "0.00",
      total: "15000.00",
      currency: "NGN",
    });

    await checkoutService.submitCheckout({
      addressId: "22222222-2222-4222-8222-222222222222",
      idempotencyKey: "checkout-key-1",
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/checkout",
      data: { addressId: "22222222-2222-4222-8222-222222222222" },
      headers: { "Idempotency-Key": "checkout-key-1" },
    });
  });
});
