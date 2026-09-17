import { describe, expect, it } from "vitest";

import {
  buildUpdatePayload,
  mapProductToEditFormValues,
} from "@/features/admin/products/lib/map-admin-product-form";
import type { AdminProductDetail } from "@/types/admin-product";

const sampleProduct: AdminProductDetail = {
  id: "prod-1",
  name: "Agbada",
  slug: "agbada",
  sku: "SKU-1",
  status: "draft",
  basePrice: "10000",
  discountPrice: null,
  currency: "NGN",
  category: { id: "550e8400-e29b-41d4-a716-446655440000", name: "Agbada", slug: "agbada" },
  brand: null,
  designer: null,
  seller: null,
  totalStock: 3,
  reservedStock: 1,
  primaryImageUrl: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  publishedAt: null,
  shortDescription: null,
  description: "Test",
  availableSizes: [],
  availableColors: [],
  tags: [],
  images: [],
  variants: [
    {
      id: "var-1",
      sku: null,
      size: "L",
      color: "Blue",
      colorHex: null,
      price: null,
      stock: 3,
      reservedStock: 1,
      availableStock: 2,
      isActive: true,
    },
  ],
};

describe("map-admin-product-form", () => {
  it("does not include reservedStock in update payloads", () => {
    const values = mapProductToEditFormValues(sampleProduct);
    const payload = buildUpdatePayload(values);

    expect(JSON.stringify(payload)).not.toContain("reservedStock");
    expect(payload.variants?.[0]).toEqual({
      size: "L",
      color: "Blue",
      colorHex: undefined,
      price: undefined,
      stock: 3,
    });
  });
});
