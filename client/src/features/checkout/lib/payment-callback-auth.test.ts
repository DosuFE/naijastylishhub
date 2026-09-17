import { describe, expect, it } from "vitest";

import {
  shouldEnablePaymentStatusPolling,
  shouldShowPaymentCallbackAuthError,
} from "@/features/checkout/lib/payment-callback-auth";

describe("payment callback auth gating", () => {
  it("does not poll when the payment reference is missing", () => {
    expect(
      shouldEnablePaymentStatusPolling({
        reference: null,
        isInitializing: false,
        isAuthenticated: true,
      }),
    ).toBe(false);
  });

  it("polls while auth initialization is in progress when a reference exists", () => {
    expect(
      shouldEnablePaymentStatusPolling({
        reference: "NSHPAY-TEST1234",
        isInitializing: true,
        isAuthenticated: false,
      }),
    ).toBe(true);
  });

  it("polls after auth restoration succeeds", () => {
    expect(
      shouldEnablePaymentStatusPolling({
        reference: "NSHPAY-TEST1234",
        isInitializing: false,
        isAuthenticated: true,
      }),
    ).toBe(true);
  });

  it("does not poll after auth bootstrap fails", () => {
    expect(
      shouldEnablePaymentStatusPolling({
        reference: "NSHPAY-TEST1234",
        isInitializing: false,
        isAuthenticated: false,
      }),
    ).toBe(false);
  });

  it("shows an auth error only after bootstrap fails with a valid reference", () => {
    expect(
      shouldShowPaymentCallbackAuthError({
        reference: "NSHPAY-TEST1234",
        isInitializing: false,
        isAuthenticated: false,
      }),
    ).toBe(true);
  });

  it("does not show an auth error while auth initialization is still running", () => {
    expect(
      shouldShowPaymentCallbackAuthError({
        reference: "NSHPAY-TEST1234",
        isInitializing: true,
        isAuthenticated: false,
      }),
    ).toBe(false);
  });
});
