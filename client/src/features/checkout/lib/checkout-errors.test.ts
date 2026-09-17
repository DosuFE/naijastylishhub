import { describe, expect, it } from "vitest";

import { checkoutErrorMessage } from "@/features/checkout/lib/checkout-errors";
import { ApiError } from "@/lib/api-client";

describe("checkoutErrorMessage", () => {
  it("maps empty cart errors to friendly copy", () => {
    expect(
      checkoutErrorMessage(
        new ApiError("Your cart is empty. Add items before checking out.", 400),
      ),
    ).toBe("Your cart is empty. Add items before checking out.");
  });

  it("does not expose infrastructure details", () => {
    expect(
      checkoutErrorMessage(new ApiError("Redis connection refused", 500)),
    ).toBe("We couldn't complete checkout. Please try again.");
  });
});
