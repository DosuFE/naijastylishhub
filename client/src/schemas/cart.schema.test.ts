import { describe, expect, it } from "vitest";

import {
  addToCartFormSchema,
  validateAddToCartInput,
} from "@/schemas/cart.schema";

describe("cart.schema", () => {
  it("requires a variant when configured", () => {
    const result = validateAddToCartInput(
      { quantity: 1 },
      { requiresVariant: true, requiresMeasurements: false },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("select");
    }
  });

  it("requires measurements when configured", () => {
    const result = validateAddToCartInput(
      { quantity: 1, variantId: "550e8400-e29b-41d4-a716-446655440000" },
      { requiresVariant: false, requiresMeasurements: true },
    );

    expect(result.ok).toBe(false);
  });

  it("accepts valid add-to-cart payloads", () => {
    const result = validateAddToCartInput(
      {
        quantity: 2,
        variantId: "550e8400-e29b-41d4-a716-446655440000",
        note: "Handle with care",
      },
      { requiresVariant: true, requiresMeasurements: false },
    );

    expect(result.ok).toBe(true);
  });

  it("rejects invalid quantities", () => {
    const parsed = addToCartFormSchema.safeParse({ quantity: 0 });

    expect(parsed.success).toBe(false);
  });
});
