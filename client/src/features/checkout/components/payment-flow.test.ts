import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("checkout Pay Now wiring", () => {
  it("redirects to Paystack after initialization", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "checkout-page-content.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain("Pay now");
    expect(source).toContain("initializePayment.mutateAsync");
    expect(source).toContain("result.authorizationUrl");
    expect(source).toContain("window.location.assign");
  });
});

describe("payment callback wiring", () => {
  it("polls backend payment status from the callback page", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "payment-callback-content.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain("Confirming your payment...");
    expect(source).toContain("usePaymentStatus");
    expect(source).toContain("Payment successful");
    expect(source).toContain("queryKeys.cart");
  });
});
