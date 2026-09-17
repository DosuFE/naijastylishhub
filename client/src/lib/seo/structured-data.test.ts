import { describe, expect, it } from "vitest";

import { catalogRoutes } from "@/config/catalog-routes";
import { siteConfig } from "@/config/site";
import { buildAbsoluteUrl, buildDefaultOgImageUrl } from "@/lib/seo/metadata";
import {
  buildBrandStructuredData,
  buildBreadcrumbListSchema,
  buildCategoryBreadcrumbItems,
  buildCategoryStructuredData,
  buildDesignerStructuredData,
  buildOrganizationSchema,
  buildProductSchema,
  buildWebSiteSchema,
  SCHEMA_ORG_CONTEXT,
} from "@/lib/seo/structured-data";
import type {
  BrandPublicDetail,
  CategoryPublicDetail,
  DesignerPublicDetail,
  ProductDetail,
} from "@/types/catalog";

function makeProduct(overrides: Partial<ProductDetail> = {}): ProductDetail {
  return {
    id: "product-1",
    name: "Royal Blue Agbada",
    slug: "royal-blue-agbada",
    shortDescription: "Hand-finished ceremonial agbada.",
    description: "A premium ceremonial agbada with detailed embroidery.",
    basePrice: 85000,
    discountPrice: null,
    effectivePrice: 85000,
    currency: "NGN",
    gender: "men",
    style: "agbada",
    fulfilmentType: "made_to_order",
    deliveryFee: 2500,
    locationState: "Lagos",
    isFeatured: true,
    ratingAverage: "4.8",
    ratingCount: 12,
    soldCount: 4,
    watcherCount: 0,
    availableStock: 3,
    availableSizes: ["L"],
    availableColors: ["Blue"],
    material: "Cotton",
    careInstructions: null,
    tags: ["agbada"],
    isCustomizable: true,
    requiresMeasurements: true,
    productionDays: 14,
    viewCount: 20,
    publishedAt: "2026-01-01T00:00:00.000Z",
    metaTitle: null,
    metaDescription: null,
    category: {
      id: "cat-1",
      name: "Agbada",
      slug: "agbada",
      path: "men/agbada",
    },
    brand: {
      id: "brand-1",
      name: "Adeyemi Atelier",
      slug: "adeyemi-atelier",
      logoUrl: null,
    },
    designer: null,
    images: [
      {
        id: "img-1",
        url: "https://cdn.example.com/agbada.jpg",
        altText: "Royal Blue Agbada",
        position: 0,
        isPrimary: true,
        blurDataUrl: null,
      },
    ],
    variants: [
      {
        id: "variant-1",
        sku: "AGB-L-BLU",
        size: "L",
        color: "Blue",
        colorHex: null,
        price: null,
        stock: 3,
        availableStock: 3,
        imageUrl: null,
        isActive: true,
      },
    ],
    createdAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("global structured data", () => {
  it("builds WebSite schema with the site name and absolute URL", () => {
    expect(buildWebSiteSchema()).toMatchObject({
      "@context": SCHEMA_ORG_CONTEXT,
      "@type": "WebSite",
      name: siteConfig.name,
      url: buildAbsoluteUrl("/"),
    });
  });

  it("builds Organization schema with the site name, URL, and logo", () => {
    expect(buildOrganizationSchema()).toEqual({
      "@context": SCHEMA_ORG_CONTEXT,
      "@type": "Organization",
      name: siteConfig.name,
      url: buildAbsoluteUrl("/"),
      logo: buildDefaultOgImageUrl(),
    });
  });
});

describe("buildProductSchema", () => {
  it("maps actual product fields and absolute product URL", () => {
    const product = makeProduct();
    const schema = buildProductSchema(product);

    expect(schema.name).toBe("Royal Blue Agbada");
    expect(schema.url).toBe(buildAbsoluteUrl(catalogRoutes.product("royal-blue-agbada")));
    expect(schema.description).toBe(product.description);
    expect(schema.image).toBe("https://cdn.example.com/agbada.jpg");
    expect(schema.sku).toBe("AGB-L-BLU");
    expect(schema.brand).toEqual({
      "@type": "Brand",
      name: "Adeyemi Atelier",
    });
    expect(schema.category).toBe("Agbada");
  });

  it("maps offer price, currency, and in-stock availability", () => {
    const schema = buildProductSchema(makeProduct());

    expect(schema.offers).toEqual({
      "@type": "Offer",
      url: buildAbsoluteUrl(catalogRoutes.product("royal-blue-agbada")),
      priceCurrency: "NGN",
      price: 85000,
      availability: `${SCHEMA_ORG_CONTEXT}/InStock`,
    });
  });

  it("maps out-of-stock availability when stock is zero", () => {
    const schema = buildProductSchema(makeProduct({ availableStock: 0 }));

    expect(schema.offers).toMatchObject({
      availability: `${SCHEMA_ORG_CONTEXT}/OutOfStock`,
    });
  });

  it("does not invent ratings or reviews", () => {
    const schema = buildProductSchema(makeProduct());

    expect(schema).not.toHaveProperty("aggregateRating");
    expect(schema).not.toHaveProperty("review");
  });

  it("omits unsupported optional fields when unavailable", () => {
    const schema = buildProductSchema(
      makeProduct({
        description: null,
        shortDescription: null,
        brand: null,
        images: [],
        variants: [],
      }),
    );

    expect(schema).not.toHaveProperty("description");
    expect(schema).not.toHaveProperty("image");
    expect(schema).not.toHaveProperty("sku");
    expect(schema).not.toHaveProperty("brand");
  });
});

describe("breadcrumb structured data", () => {
  it("uses absolute URLs in BreadcrumbList items", () => {
    const schema = buildBreadcrumbListSchema([
      { name: "Home", path: "/" },
      { name: "Agbada", path: "/c/agbada" },
    ]);

    expect(schema.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: buildAbsoluteUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Agbada",
        item: buildAbsoluteUrl("/c/agbada"),
      },
    ]);
  });

  it("builds category breadcrumbs from actual breadcrumb data only", () => {
    const category: CategoryPublicDetail = {
      id: "cat-leaf",
      name: "Agbada",
      slug: "agbada",
      description: null,
      imageUrl: null,
      iconName: null,
      parentId: "cat-men",
      path: "men/agbada",
      depth: 1,
      gender: "men",
      position: 0,
      productCount: 1,
      isFeatured: false,
      culturalMeaning: null,
      originRegion: null,
      occasions: null,
      metaTitle: null,
      metaDescription: null,
      children: [],
      breadcrumb: [
        {
          id: "cat-men",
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
        },
        {
          id: "cat-leaf",
          name: "Agbada",
          slug: "agbada",
          description: null,
          imageUrl: null,
          iconName: null,
          parentId: "cat-men",
          path: "men/agbada",
          depth: 1,
          gender: "men",
          position: 0,
          productCount: 1,
          isFeatured: false,
        },
      ],
    };

    const items = buildCategoryBreadcrumbItems(category);

    expect(items.map((item) => item.name)).toEqual([
      "Home",
      "Categories",
      "Men",
      "Agbada",
    ]);
    expect(items.at(-1)?.path).toBe(catalogRoutes.category("agbada"));
    expect(items.some((item) => item.name === "Women")).toBe(false);
  });

  it("builds brand breadcrumbs with the actual brand URL", () => {
    const brand: BrandPublicDetail = {
      id: "brand-1",
      name: "Swiss Voile",
      slug: "swiss-voile",
      description: null,
      logoUrl: null,
      bannerUrl: null,
      websiteUrl: null,
      countryOfOrigin: "NG",
      productCount: 2,
      isFeatured: false,
      metaTitle: null,
      metaDescription: null,
    };

    const schema = buildBrandStructuredData(brand);
    const lastItem = (schema.itemListElement as Array<{ item: string }>).at(-1);

    expect(lastItem?.item).toBe(buildAbsoluteUrl("/brand-store/swiss-voile"));
  });

  it("builds designer breadcrumbs with the actual designer URL", () => {
    const designer: DesignerPublicDetail = {
      id: "designer-1",
      storeName: "Adeyemi Couture",
      slug: "adeyemi-couture",
      bio: null,
      logoUrl: null,
      bannerUrl: null,
      city: "Lagos",
      state: "Lagos",
      verificationLevel: "business_verified",
      ratingAverage: "4.9",
      ratingCount: 10,
      productCount: 5,
      averageLeadTimeDays: 7,
      isAcceptingOrders: true,
      instagramHandle: null,
      approvedAt: null,
    };

    const schema = buildDesignerStructuredData(designer);
    const lastItem = (schema.itemListElement as Array<{ item: string }>).at(-1);

    expect(lastItem?.item).toBe(
      buildAbsoluteUrl("/designer/adeyemi-couture"),
    );
  });
});

describe("entity structured data wrappers", () => {
  it("returns category breadcrumb schema", () => {
    const category = buildCategoryStructuredData({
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
      culturalMeaning: null,
      originRegion: null,
      occasions: null,
      metaTitle: null,
      metaDescription: null,
      children: [],
      breadcrumb: [
        {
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
        },
      ],
    });

    expect(category["@type"]).toBe("BreadcrumbList");
  });
});
