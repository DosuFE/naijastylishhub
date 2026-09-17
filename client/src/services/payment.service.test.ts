import { beforeEach, describe, expect, it, vi } from "vitest";

import { paymentService } from "@/services/payment.service";

const apiRequest = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

describe("paymentService", () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  it("initializes payment with the order number", async () => {
    apiRequest.mockResolvedValue({
      authorizationUrl: "https://checkout.paystack.com/test",
      accessCode: "access-code",
      reference: "NSHPAY-TEST1234",
    });

    await paymentService.initializePayment({ orderNumber: "NSH-TEST1234" });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/payments/initialize",
      data: { orderNumber: "NSH-TEST1234" },
    });
  });

  it("loads payment status by reference", async () => {
    apiRequest.mockResolvedValue({
      reference: "NSHPAY-TEST1234",
      status: "pending",
      orderNumber: "NSH-TEST1234",
      orderStatus: "pending",
      amount: "15000.00",
      currency: "NGN",
    });

    await paymentService.getPaymentStatus("NSHPAY-TEST1234");

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/payments/NSHPAY-TEST1234/status",
    });
  });
});
