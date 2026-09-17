import { describe, expect, it } from "vitest";

import { buildAdminProductCreateFormData } from "@/features/admin/products/lib/build-admin-product-form-data";

describe("buildAdminProductCreateFormData", () => {
  it("serializes variants and tags as JSON strings", () => {
    const formData = buildAdminProductCreateFormData(
      {
        sellerUserId: "22222222-2222-2222-2222-222222222222",
        name: "Royal Blue Agbada",
        basePrice: 78000,
        categoryId: "11111111-1111-1111-1111-111111111111",
        tags: ["owambe"],
        variants: [{ stock: 2, size: "L" }],
      },
      [],
    );

    expect(formData.get("variants")).toBe(JSON.stringify([{ stock: 2, size: "L" }]));
    expect(formData.get("tags")).toBe(JSON.stringify(["owambe"]));
  });
});
