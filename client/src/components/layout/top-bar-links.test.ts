import { describe, expect, it } from "vitest";

import {
  buildTopBarMarketplaceLinks,
  getVisibleTopBarLeftLinks,
  getVisibleTopBarRightLinks,
  isRoutableTopBarHref,
  NEW_IN_SEARCH_HREF,
  topBarLeftLinks,
  topBarLinkConfig,
  topBarRightLinks,
} from "@/components/layout/top-bar-links";

const FORBIDDEN_VISIBLE_HREFS = [
  "/new-in",
  "/styles",
  "/support",
  "/account",
  "/account/wishlist",
] as const;

describe("top bar link integrity", () => {
  it("routes every visible TopBar link through isRoutableTopBarHref", () => {
    for (const link of [...topBarLeftLinks, ...topBarRightLinks]) {
      expect(isRoutableTopBarHref(link.href)).toBe(true);
    }
  });

  it("does not expose /new-in as a visible href", () => {
    const visibleHrefs = [
      ...getVisibleTopBarLeftLinks(),
      ...getVisibleTopBarRightLinks(),
    ].map((link) => link.href);

    expect(visibleHrefs).not.toContain("/new-in");
  });

  it("maps New in to the newest-products search URL", () => {
    const newInLink = getVisibleTopBarLeftLinks().find(
      (link) => link.label === "New in",
    );

    expect(newInLink?.href).toBe("/search?sortBy=createdAt&sortOrder=DESC");
    expect(NEW_IN_SEARCH_HREF).toBe("/search?sortBy=createdAt&sortOrder=DESC");
  });

  it("hides /styles", () => {
    expect(
      topBarLinkConfig.left.find((link) => link.href === "/styles")?.status,
    ).toBe("hidden");
    expect(getVisibleTopBarLeftLinks().some((link) => link.href === "/styles")).toBe(
      false,
    );
  });

  it("hides /support", () => {
    expect(
      topBarLinkConfig.left.find((link) => link.href === "/support")?.status,
    ).toBe("hidden");
    expect(getVisibleTopBarLeftLinks().some((link) => link.href === "/support")).toBe(
      false,
    );
  });

  it("hides /account", () => {
    expect(
      topBarLinkConfig.right.find((link) => link.href === "/account")?.status,
    ).toBe("hidden");
    expect(getVisibleTopBarRightLinks().some((link) => link.href === "/account")).toBe(
      false,
    );
  });

  it("hides /account/wishlist", () => {
    expect(
      topBarLinkConfig.right.find((link) => link.href === "/account/wishlist")
        ?.status,
    ).toBe("hidden");
    expect(
      getVisibleTopBarRightLinks().some((link) => link.href === "/account/wishlist"),
    ).toBe(false);
  });

  it("keeps Brands visible", () => {
    expect(getVisibleTopBarLeftLinks()).toContainEqual({
      label: "Brands",
      href: "/brands",
    });
  });

  it("keeps Designers visible", () => {
    expect(getVisibleTopBarLeftLinks()).toContainEqual({
      label: "Designers",
      href: "/designers",
    });
  });

  it("keeps Sell with us visible", () => {
    expect(getVisibleTopBarRightLinks()).toContainEqual({
      label: "Sell with us",
      href: "/sell",
      emphasis: true,
    });
  });

  it("does not expose duplicate hrefs among visible marketplace links", () => {
    const marketplaceHrefs = buildTopBarMarketplaceLinks().map((link) => link.href);

    expect(new Set(marketplaceHrefs).size).toBe(marketplaceHrefs.length);
  });

  it("returns no hidden or dead targets from buildTopBarMarketplaceLinks", () => {
    const marketplaceHrefs = buildTopBarMarketplaceLinks().map((link) => link.href);

    for (const href of FORBIDDEN_VISIBLE_HREFS) {
      expect(marketplaceHrefs).not.toContain(href);
    }

    for (const href of marketplaceHrefs) {
      expect(isRoutableTopBarHref(href)).toBe(true);
    }
  });
});
