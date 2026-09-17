import { describe, expect, it } from "vitest";

import {
  footerSections,
  getVisibleFooterLinks,
  getVisibleFooterSections,
  isRoutableFooterHref,
} from "@/components/layout/footer-links";

const EXPECTED_VISIBLE_HREFS = [
  "/register",
  "/sell",
  "/c/men",
  "/c/women",
  "/c/unisex",
  "/c/fabrics",
] as const;

const FORBIDDEN_VISIBLE_HREFS = [
  "/sell/plans",
  "/deals",
  "/buyer-protection",
  "/delivery",
  "/returns",
  "/account/selling",
  "/sell/verification",
  "/sell/guidelines",
  "/styles",
  "/support",
  "/support/complaints",
  "/support/contact",
  "/size-guide",
  "/support/report",
  "/about",
  "/careers",
  "/legal/terms",
  "/legal/privacy",
  "/legal/cookies",
] as const;

describe("footer link integrity", () => {
  it("routes every visible footer href through isRoutableFooterHref", () => {
    for (const link of getVisibleFooterLinks()) {
      expect(isRoutableFooterHref(link.href)).toBe(true);
    }
  });

  it("excludes hidden links from getVisibleFooterSections", () => {
    const visibleHrefs = new Set(
      getVisibleFooterLinks().map((link) => link.href),
    );

    for (const section of footerSections) {
      for (const link of section.links) {
        if (link.status === "hidden") {
          expect(visibleHrefs.has(link.href)).toBe(false);
        }
      }
    }
  });

  it("does not expose /sell/plans in visible footer links", () => {
    expect(
      getVisibleFooterLinks().some((link) => link.href === "/sell/plans"),
    ).toBe(false);
  });

  it("remaps Plans and commission to /sell", () => {
    const plansLink = footerSections
      .find((section) => section.title === "Sell")
      ?.links.find((link) => link.label === "Plans and commission");

    expect(plansLink?.href).toBe("/sell");
    expect(plansLink?.status).toBe("live");
  });

  it("preserves footer section titles", () => {
    expect(getVisibleFooterSections().map((section) => section.title)).toEqual([
      "Buy",
      "Sell",
      "Categories",
      "Help",
      "Company",
    ]);
  });

  it("does not expose forbidden hrefs among visible footer links", () => {
    const visibleHrefs = getVisibleFooterLinks().map((link) => link.href);

    for (const href of FORBIDDEN_VISIBLE_HREFS) {
      expect(visibleHrefs).not.toContain(href);
    }
  });

  it("matches the expected live footer href set", () => {
    const visibleHrefs = getVisibleFooterLinks().map((link) => link.href);

    expect(new Set(visibleHrefs)).toEqual(new Set(EXPECTED_VISIBLE_HREFS));
    expect(visibleHrefs).toHaveLength(7);
  });

  it("preserves section ordering in getVisibleFooterSections", () => {
    const visibleSections = getVisibleFooterSections();

    expect(visibleSections.map((section) => section.title)).toEqual([
      "Buy",
      "Sell",
      "Categories",
      "Help",
      "Company",
    ]);

    expect(visibleSections[0]?.links.map((link) => link.href)).toEqual([
      "/register",
    ]);
    expect(visibleSections[1]?.links.map((link) => link.href)).toEqual([
      "/sell",
      "/sell",
    ]);
    expect(visibleSections[2]?.links.map((link) => link.href)).toEqual([
      "/c/men",
      "/c/women",
      "/c/unisex",
      "/c/fabrics",
    ]);
    expect(visibleSections[3]?.links).toEqual([]);
    expect(visibleSections[4]?.links).toEqual([]);
  });
});
