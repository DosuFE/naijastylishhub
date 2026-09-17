import { describe, expect, it } from "vitest";

import {
  PAYMENT_POLL_MAX_ATTEMPTS,
  isPaymentPollExhausted,
} from "@/features/checkout/hooks/use-payment-status";

describe("isPaymentPollExhausted", () => {
  it("returns false while payment is still pending and polling continues", () => {
    expect(
      isPaymentPollExhausted({
        status: "pending",
        isFetching: true,
        fetchFailureCount: 0,
        dataUpdateCount: 3,
      }),
    ).toBe(false);
  });

  it("returns true after bounded polling attempts are exhausted", () => {
    expect(
      isPaymentPollExhausted({
        status: "pending",
        isFetching: false,
        fetchFailureCount: 0,
        dataUpdateCount: PAYMENT_POLL_MAX_ATTEMPTS,
      }),
    ).toBe(true);
  });

  it("returns false once payment reaches a terminal status", () => {
    expect(
      isPaymentPollExhausted({
        status: "paid",
        isFetching: false,
        fetchFailureCount: 0,
        dataUpdateCount: PAYMENT_POLL_MAX_ATTEMPTS,
      }),
    ).toBe(false);
  });
});
