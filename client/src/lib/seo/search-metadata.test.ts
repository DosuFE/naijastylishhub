import { describe, expect, it } from "vitest";

import {
  buildSearchPageMetadata,
  INDEX_FOLLOW_ROBOTS,
  NOINDEX_FOLLOW_ROBOTS,
  shouldNoindexSearchParams,
} from "@/lib/seo/search-metadata";

describe("shouldNoindexSearchParams", () => {
  it("keeps clean /search indexable", () => {
    expect(shouldNoindexSearchParams({})).toBe(false);
  });

  it("noindexes text search queries", () => {
    expect(shouldNoindexSearchParams({ q: "test" })).toBe(true);
  });

  it("noindexes category filters", () => {
    expect(shouldNoindexSearchParams({ category: "men" })).toBe(true);
  });

  it("noindexes sort parameters", () => {
    expect(
      shouldNoindexSearchParams({
        sortBy: "createdAt",
        sortOrder: "DESC",
      }),
    ).toBe(true);
    expect(shouldNoindexSearchParams({ sortBy: "createdAt" })).toBe(true);
  });

  it("noindexes explicit page=1", () => {
    expect(shouldNoindexSearchParams({ page: "1" })).toBe(true);
  });

  it("noindexes page>1", () => {
    expect(shouldNoindexSearchParams({ page: "2" })).toBe(true);
  });
});

describe("buildSearchPageMetadata", () => {
  it("marks clean /search as indexable with /search canonical", () => {
    const metadata = buildSearchPageMetadata({});

    expect(metadata.robots).toEqual(INDEX_FOLLOW_ROBOTS);
    expect(metadata.alternates).toEqual({ canonical: "/search" });
  });

  it("noindexes query variants while keeping /search canonical", () => {
    const metadata = buildSearchPageMetadata({ q: "agbada" });

    expect(metadata.robots).toEqual(NOINDEX_FOLLOW_ROBOTS);
    expect(metadata.alternates).toEqual({ canonical: "/search" });
  });

  it("noindexes paginated search while keeping /search canonical", () => {
    expect(buildSearchPageMetadata({ page: "1" }).robots).toEqual(
      NOINDEX_FOLLOW_ROBOTS,
    );
    expect(buildSearchPageMetadata({ page: "2" }).robots).toEqual(
      NOINDEX_FOLLOW_ROBOTS,
    );
    expect(buildSearchPageMetadata({ page: "2" }).alternates).toEqual({
      canonical: "/search",
    });
  });
});

describe("utility noindex robots constant", () => {
  it("matches the auth and cart noindex policy", () => {
    expect(NOINDEX_FOLLOW_ROBOTS).toEqual({ index: false, follow: true });
  });
});
