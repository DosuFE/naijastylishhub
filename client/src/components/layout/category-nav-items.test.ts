import { describe, expect, it } from "vitest";

import { catalogRoutes } from "@/config/catalog-routes";
import type { CategoryTreeNode } from "@/types/catalog";

import {
  buildCategoryNavItems,
  buildFallbackCategoryNavItems,
  flattenCategoryTree,
  HIGHLIGHT_CATEGORY_SLUGS,
  STATIC_MARKETPLACE_NAV,
} from "./category-nav-items";

function makeNode(
  partial: Partial<CategoryTreeNode> & Pick<CategoryTreeNode, "name" | "slug">,
  children: CategoryTreeNode[] = [],
): CategoryTreeNode {
  return {
    id: partial.id ?? partial.slug,
    description: null,
    imageUrl: null,
    iconName: null,
    parentId: null,
    path: partial.slug,
    depth: partial.depth ?? 0,
    gender: partial.gender ?? null,
    position: partial.position ?? 0,
    productCount: 0,
    isFeatured: false,
    children,
    ...partial,
  };
}

const sampleTree: CategoryTreeNode[] = [
  makeNode({ name: "Men", slug: "men", depth: 0, position: 0 }, [
    makeNode({ name: "Agbada", slug: "agbada", depth: 1, position: 0 }),
  ]),
  makeNode({ name: "Women", slug: "women", depth: 0, position: 1 }, [
    makeNode({ name: "Lace", slug: "lace", depth: 1, position: 0 }),
    makeNode({ name: "Aso-Ebi", slug: "aso-ebi", depth: 1, position: 1 }),
    makeNode({ name: "Wedding gowns", slug: "wedding-gowns", depth: 1, position: 2 }),
  ]),
  makeNode({ name: "Unisex", slug: "unisex", depth: 0, position: 2 }, [
    makeNode({ name: "Fabrics", slug: "fabrics", depth: 1, position: 0 }),
  ]),
];

describe("buildCategoryNavItems", () => {
  it("maps the API tree into nav links using catalogRoutes.category", () => {
    const items = buildCategoryNavItems(sampleTree);

    expect(items[0]).toEqual({
      label: "All categories",
      href: catalogRoutes.categories,
    });
    expect(items.find((item) => item.label === "Men")).toEqual({
      label: "Men",
      href: "/c/men",
    });
    expect(items.find((item) => item.label === "Women")).toEqual({
      label: "Women",
      href: "/c/women",
    });
  });

  it("includes highlighted child categories without duplicating department links", () => {
    const items = buildCategoryNavItems(sampleTree);
    const hrefs = items.map((item) => item.href);

    expect(hrefs.filter((href) => href === "/c/agbada")).toHaveLength(1);
    expect(hrefs.filter((href) => href === "/c/lace")).toHaveLength(1);
    expect(items.find((item) => item.label === "Wedding")).toEqual({
      label: "Wedding",
      href: "/c/wedding-gowns",
    });
  });

  it("keeps static marketplace destinations at the end", () => {
    const items = buildCategoryNavItems(sampleTree);
    const tail = items.slice(-STATIC_MARKETPLACE_NAV.length);

    expect(tail).toEqual(
      STATIC_MARKETPLACE_NAV.map((item) => ({ ...item })),
    );
  });

  it("does not invent categories missing from the API tree", () => {
    const sparseTree = [makeNode({ name: "Men", slug: "men" })];
    const items = buildCategoryNavItems(sparseTree);
    const labels = items.map((item) => item.label);

    for (const slug of HIGHLIGHT_CATEGORY_SLUGS) {
      if (slug === "agbada") {
        continue;
      }

      expect(labels).not.toContain(slug);
    }
  });

  it("returns fallback nav for an empty tree", () => {
    expect(buildCategoryNavItems([])).toEqual(buildFallbackCategoryNavItems());
  });
});

describe("flattenCategoryTree", () => {
  it("flattens nested category nodes", () => {
    const flat = flattenCategoryTree(sampleTree);
    const slugs = flat.map((node) => node.slug);

    expect(slugs).toContain("men");
    expect(slugs).toContain("agbada");
    expect(slugs).toContain("fabrics");
  });
});

describe("buildFallbackCategoryNavItems", () => {
  it("includes All categories and static marketplace links", () => {
    const items = buildFallbackCategoryNavItems();

    expect(items[0]?.href).toBe(catalogRoutes.categories);
    expect(items.some((item) => item.href === catalogRoutes.brands)).toBe(true);
    expect(items.some((item) => item.href === catalogRoutes.designers)).toBe(true);
    expect(items.some((item) => item.href === "/sell")).toBe(true);
  });
});
