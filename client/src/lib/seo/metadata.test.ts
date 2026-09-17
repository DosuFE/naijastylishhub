import { describe, expect, it } from "vitest";

import { siteConfig } from "@/config/site";
import {
  buildAbsoluteUrl,
  buildCanonicalPath,
  buildDefaultOgImageUrl,
  buildPageMetadata,
  buildSellPlanCanonicalPath,
  DEFAULT_OG_IMAGE_PATH,
} from "@/lib/seo/metadata";

describe("buildCanonicalPath", () => {
  it("normalizes paths without a leading slash", () => {
    expect(buildCanonicalPath("brands")).toBe("/brands");
  });

  it("strips query strings and trailing slashes", () => {
    expect(buildCanonicalPath("/search?q=agbada")).toBe("/search");
    expect(buildCanonicalPath("/sell/")).toBe("/sell");
  });

  it("preserves nested static paths", () => {
    expect(buildCanonicalPath("/sell/plans/stall")).toBe("/sell/plans/stall");
  });
});

describe("buildAbsoluteUrl", () => {
  it("resolves canonical paths against the configured site origin", () => {
    expect(buildAbsoluteUrl("/brands")).toBe(`${siteConfig.url}/brands`);
  });
});

describe("default OG image", () => {
  it("uses the public default asset path", () => {
    expect(DEFAULT_OG_IMAGE_PATH).toBe("/og-default.png");
  });

  it("builds an absolute default OG image URL from metadataBase origin", () => {
    expect(buildDefaultOgImageUrl()).toBe(`${siteConfig.url}/og-default.png`);
  });
});

describe("buildPageMetadata", () => {
  it("preserves supplied title and description", () => {
    const metadata = buildPageMetadata({
      title: "Search products",
      description: "Search Nigerian fashion.",
      canonicalPath: "/search",
    });

    expect(metadata.title).toBe("Search products");
    expect(metadata.description).toBe("Search Nigerian fashion.");
  });

  it("sets canonical, Open Graph, and Twitter image URLs", () => {
    const metadata = buildPageMetadata({
      title: "Product brands",
      description: "Browse brands.",
      canonicalPath: "/brands",
    });

    expect(metadata.alternates).toEqual({ canonical: "/brands" });
    expect(metadata.openGraph).toMatchObject({
      url: "/brands",
      title: "Product brands",
      description: "Browse brands.",
      images: [{ url: `${siteConfig.url}/og-default.png` }],
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Product brands",
      description: "Browse brands.",
      images: [`${siteConfig.url}/og-default.png`],
    });
  });

  it("includes optional robots metadata when provided", () => {
    const metadata = buildPageMetadata({
      title: "Your bag",
      description: "Review your bag.",
      canonicalPath: "/cart",
      robots: { index: false, follow: true },
    });

    expect(metadata.robots).toEqual({ index: false, follow: true });
  });

  it("supports absolute title objects", () => {
    const metadata = buildPageMetadata({
      title: { absolute: "NaijaStyleHub — Home" },
      description: "Home page.",
      canonicalPath: "/",
    });

    expect(metadata.openGraph?.title).toBe("NaijaStyleHub — Home");
    expect(metadata.twitter?.title).toBe("NaijaStyleHub — Home");
  });
});

describe("buildSellPlanCanonicalPath", () => {
  it("builds canonical paths from plan slugs", () => {
    expect(buildSellPlanCanonicalPath("stall")).toBe("/sell/plans/stall");
    expect(buildSellPlanCanonicalPath("shop")).toBe("/sell/plans/shop");
  });
});
