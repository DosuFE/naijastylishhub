import { describe, expect, it } from "vitest";

import {
  parsePaymentReference,
  parsePaymentReferenceFromSearchParams,
} from "@/features/checkout/lib/parse-payment-reference";

describe("parsePaymentReference", () => {
  it("returns a trimmed reference value", () => {
    expect(parsePaymentReference("  NSHPAY-TEST1234  ")).toBe("NSHPAY-TEST1234");
  });

  it("returns null for empty values", () => {
    expect(parsePaymentReference(null)).toBeNull();
    expect(parsePaymentReference("")).toBeNull();
    expect(parsePaymentReference("   ")).toBeNull();
  });

  it("uses the first value when an array is provided", () => {
    expect(parsePaymentReference(["NSHPAY-FIRST", "NSHPAY-SECOND"])).toBe(
      "NSHPAY-FIRST",
    );
  });
});

describe("parsePaymentReferenceFromSearchParams", () => {
  it("reads reference from the reference query param", () => {
    const reference = parsePaymentReferenceFromSearchParams((name) =>
      name === "reference" ? "NSHPAY-REF" : null,
    );

    expect(reference).toBe("NSHPAY-REF");
  });

  it("falls back to trxref when reference is missing", () => {
    const reference = parsePaymentReferenceFromSearchParams((name) =>
      name === "trxref" ? "NSHPAY-TRX" : null,
    );

    expect(reference).toBe("NSHPAY-TRX");
  });
});
