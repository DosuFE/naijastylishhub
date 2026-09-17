import { describe, expect, it } from "vitest";

import { catalogRoutes } from "@/config/catalog-routes";
import { siteConfig } from "@/config/site";
import { buildAbsoluteUrl } from "@/lib/seo/metadata";
import {
  buildBrandSitemapEntries,
  buildCategorySitemapEntries,
  buildDesignerSitemapEntries,
  buildProductSitemapEntries,
  buildSitemapFromCatalog,
  buildStaticSitemapEntries,
  dedupeSitemapEntries,
  resolveProductLastModified,
  STATIC_SITEMAP_PATHS,
  toSitemapAbsoluteUrl,
} from "@/lib/seo/sitemap";
import type {
  BrandPublicSummary,
  CategoryPublicSummary,
  DesignerPublicSummary,
  ProductCard,
} from "@/types/catalog";

function makeProduct(
  overrides: Partial<ProductCard> = {},
): ProductCard {
  return {
    id: "product-1",
    name: "Royal Blue Agbada",
    slug: "royal-blue-agbada",
    shortDescription: null,
    basePrice: 85000,
    discountPrice: null,
    effectivePrice: 85000,
    currency: "NGN",
    gender: "men",
    style: "agbada",
    fulfilmentType: "ready_to_wear",
    deliveryFee: 0,
    locationState: null,
    isFeatured: false,
    ratingAverage: "0",
    ratingCount: 0,
    soldCount: 0,
    watcherCount: 0,
    availableStock: 1,
    availableSizes: [],
    availableColors: [],
    primaryImage: null,
    category: { id: "cat-1", name: "Agbada", slug: "agbada", path: null },
    brand: null,
    designer: null,
    createdAt: "2026-01-15T10:00:00.000Z",
    ...overrides,
  };
}

describe("buildStaticSitemapEntries", () => {
  it("includes the core static public routes", () => {
    const urls = buildStaticSitemapEntries().map((entry) => entry.url);

    for (const path of STATIC_SITEMAP_PATHS) {
      expect(urls).toContain(buildAbsoluteUrl(path));
    }
  });

  it("includes valid sell-plan URLs", () => {
    const urls = buildStaticSitemapEntries().map((entry) => entry.url);

    expect(urls).toContain(buildAbsoluteUrl("/sell/plans/stall"));
    expect(urls).toContain(buildAbsoluteUrl("/sell/plans/shop"));
    expect(urls).toContain(buildAbsoluteUrl("/sell/plans/showroom"));
  });
});

describe("dynamic sitemap entries", () => {
  it("builds canonical product URLs with real lastModified timestamps", () => {
    const entries = buildProductSitemapEntries([makeProduct()]);

    expect(entries).toEqual([
      {
        url: buildAbsoluteUrl(catalogRoutes.product("royal-blue-agbada")),
        lastModified: new Date("2026-01-15T10:00:00.000Z"),
      },
    ]);
  });

  it("uses category, brand-store, and designer route helpers", () => {
    const category: CategoryPublicSummary = {
      id: "cat-1",
      name: "Men",
      slug: "men",
      description: null,
      imageUrl: null,
      iconName: null,
      parentId: null,
      path: "men",
      depth: 0,
      gender: "men",
      position: 0,
      productCount: 1,
      isFeatured: false,
    };

    const brand: BrandPublicSummary = {
      id: "brand-1",
      name: "Swiss Voile",
      slug: "swiss-voile",
      description: null,
      logoUrl: null,
      bannerUrl: null,
      websiteUrl: null,
      countryOfOrigin: "NG",
      productCount: 1,
      isFeatured: false,
    };

    const designer: DesignerPublicSummary = {
      id: "designer-1",
      storeName: "Adeyemi Couture",
      slug: "adeyemi-couture",
      bio: null,
      logoUrl: null,
      bannerUrl: null,
      city: null,
      state: null,
      verificationLevel: "business_verified",
      ratingAverage: "4.9",
      ratingCount: 1,
      productCount: 1,
      averageLeadTimeDays: 7,
      isAcceptingOrders: true,
      instagramHandle: null,
    };

    expect(buildCategorySitemapEntries([category])[0]?.url).toBe(
      buildAbsoluteUrl("/c/men"),
    );
    expect(buildBrandSitemapEntries([brand])[0]?.url).toBe(
      buildAbsoluteUrl("/brand-store/swiss-voile"),
    );
    expect(buildDesignerSitemapEntries([designer])[0]?.url).toBe(
      buildAbsoluteUrl("/designer/adeyemi-couture"),
    );
  });

  it("omits invalid slugs and deduplicates URLs", () => {
    const entries = buildSitemapFromCatalog({
      products: [
        makeProduct({ slug: "royal-blue-agbada" }),
        makeProduct({ slug: "royal-blue-agbada" }),
        makeProduct({ slug: "   " }),
      ],
      categories: [],
      brands: [],
      designers: [],
    });

    const productUrls = entries.filter((entry) =>
      entry.url.includes("/product/"),
    );

    expect(productUrls).toHaveLength(1);
    expect(dedupeSitemapEntries(entries)).toHaveLength(entries.length);
  });
});

describe("sitemap URL policy", () => {
  it("builds absolute URLs without query strings", () => {
    expect(toSitemapAbsoluteUrl("/search")).toBe(`${siteConfig.url}/search`);
    expect(() => toSitemapAbsoluteUrl("/search?q=test")).toThrow(
      /query strings/i,
    );
  });

  it("excludes utility and auth routes from the sitemap output", () => {
    const urls = buildSitemapFromCatalog({
      products: [],
      categories: [],
      brands: [],
      designers: [],
    }).map((entry) => entry.url);

    expect(urls).not.toContain(buildAbsoluteUrl("/cart"));
    expect(urls).not.toContain(buildAbsoluteUrl("/login"));
    expect(urls).not.toContain(buildAbsoluteUrl("/register"));
    expect(urls.every((url) => !url.includes("?"))).toBe(true);
  });
});

describe("resolveProductLastModified", () => {
  it("uses the product createdAt timestamp when valid", () => {
    expect(resolveProductLastModified(makeProduct())).toEqual(
      new Date("2026-01-15T10:00:00.000Z"),
    );
  });

  it("returns undefined for invalid timestamps", () => {
    expect(
      resolveProductLastModified(makeProduct({ createdAt: "not-a-date" })),
    ).toBeUndefined();
  });

  it("does not generate a fake current timestamp", () => {
    const entry = buildProductSitemapEntries([
      makeProduct({ createdAt: "not-a-date" }),
    ])[0];

    expect(entry?.lastModified).toBeUndefined();
  });
});
