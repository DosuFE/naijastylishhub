import { describe, expect, it } from "vitest";

import {
  adminProductCreateSchema,
  parseTagsInput,
} from "@/schemas/admin-product.schema";

describe("adminProductCreateSchema", () => {
  it("requires sellerUserId", () => {
    const result = adminProductCreateSchema.safeParse({
      name: "Royal Blue Agbada",
      basePrice: 78000,
      categoryId: "550e8400-e29b-41d4-a716-446655440000",
      variants: [{ stock: 1 }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects discount above base price", () => {
    const result = adminProductCreateSchema.safeParse({
      sellerUserId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      name: "Royal Blue Agbada",
      basePrice: 1000,
      discountPrice: 2000,
      categoryId: "550e8400-e29b-41d4-a716-446655440000",
      variants: [{ stock: 1 }],
    });

    expect(result.success).toBe(false);
  });

  it("accepts a valid create payload", () => {
    const result = adminProductCreateSchema.safeParse({
      sellerUserId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
      name: "Royal Blue Agbada",
      basePrice: 78000,
      categoryId: "550e8400-e29b-41d4-a716-446655440000",
      variants: [{ stock: 2, size: "L" }],
    });

    expect(result.success).toBe(true);
  });
});

describe("parseTagsInput", () => {
  it("parses comma-separated tags", () => {
    expect(parseTagsInput("owambe, lace")).toEqual(["owambe", "lace"]);
  });
});
