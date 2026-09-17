import { describe, expect, it, vi, beforeEach } from "vitest";

import {
  fulfilmentLabels,
  parseRatingAverage,
  productSwatchIndex,
  verificationBadges,
} from "@/lib/catalog-display";
import { stableCatalogParams } from "@/lib/catalog-query";
import { catalogService } from "@/services/catalog.service";
import type { ProductCard } from "@/types/catalog";

const sampleProduct: ProductCard = {
  id: "prod-1",
  name: "Royal Blue Agbada",
  slug: "royal-blue-agbada",
  shortDescription: "Hand-embroidered ceremonial set",
  basePrice: 240000,
  discountPrice: 185000,
  effectivePrice: 185000,
  currency: "NGN",
  gender: "men",
  style: null,
  fulfilmentType: "made_to_order",
  deliveryFee: 0,
  locationState: "Lagos",
  isFeatured: true,
  ratingAverage: "4.8",
  ratingCount: 12,
  soldCount: 5,
  watcherCount: 3,
  availableStock: 10,
  availableSizes: ["L", "XL"],
  availableColors: ["Blue"],
  primaryImage: {
    url: "https://cdn.example.com/agbada.jpg",
    altText: "Royal blue agbada",
    blurDataUrl: null,
  },
  category: {
    id: "cat-1",
    name: "Agbada",
    slug: "agbada",
    path: "men/agbada",
  },
  brand: null,
  designer: {
    id: "des-1",
    storeName: "Adeyemi Couture",
    slug: "adeyemi-couture",
    logoUrl: null,
    state: "Lagos",
  },
  createdAt: "2026-01-01T00:00:00.000Z",
};

const apiRequest = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

describe("catalog-display utilities", () => {
  it("parses rating averages safely", () => {
    expect(parseRatingAverage("4.75")).toBe(4.75);
    expect(parseRatingAverage("invalid")).toBe(0);
  });

  it("returns stable swatch indexes", () => {
    expect(productSwatchIndex("abc")).toBe(productSwatchIndex("abc"));
    expect(productSwatchIndex("abc")).not.toBe(productSwatchIndex("xyz"));
  });

  it("maps fulfilment and verification labels", () => {
    expect(fulfilmentLabels.made_to_order).toBe("Made to order");
    expect(verificationBadges.business_verified).toBe("Verified shop");
  });
});

describe("catalog product card shape", () => {
  it("exposes listing fields without internal seller data", () => {
    expect(sampleProduct.name).toBeTruthy();
    expect(sampleProduct.effectivePrice).toBeLessThan(sampleProduct.basePrice);
    expect(sampleProduct.designer?.storeName).toBe("Adeyemi Couture");
    expect(sampleProduct).not.toHaveProperty("sellerId");
    expect(sampleProduct).not.toHaveProperty("reservedStock");
  });
});

describe("catalog query params", () => {
  it("builds deterministic category filter params", () => {
    expect(
      stableCatalogParams({
        category: "agbada",
        page: 2,
        limit: 12,
      }),
    ).toEqual({
      category: "agbada",
      limit: 12,
      page: 2,
    });
  });
});

describe("category and designer catalog integration", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    apiRequest.mockResolvedValue({ items: [], meta: { totalItems: 0 } });
  });

  it("requests category-scoped products with encoded slugs", async () => {
    await catalogService.getProducts({
      category: "men/agbada",
      page: 1,
      limit: 8,
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/products?category=men%2Fagbada&limit=8&page=1",
    });
  });

  it("requests designer directory and detail endpoints", async () => {
    await catalogService.getDesigners({ page: 1, limit: 48 });
    await catalogService.getDesignerBySlug("adeyemi-couture", {
      page: 1,
      limit: 12,
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/designers?limit=48&page=1",
    });
    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/designers/adeyemi-couture?limit=12&page=1",
    });
  });

  it("requests product detail by slug", async () => {
    await catalogService.getProductBySlug("royal-blue-agbada");

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/products/royal-blue-agbada",
    });
  });
});
