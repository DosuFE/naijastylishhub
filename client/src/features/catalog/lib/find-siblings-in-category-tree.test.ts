import { describe, expect, it } from "vitest";

import type { CategoryTreeNode } from "@/types/catalog";

import { findSiblingsInCategoryTree } from "./find-siblings-in-category-tree";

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
    path: partial.path ?? partial.slug,
    depth: partial.depth ?? 0,
    gender: partial.gender ?? null,
    position: partial.position ?? 0,
    productCount: 0,
    isFeatured: false,
    children,
    ...partial,
  };
}

const nestedTree: CategoryTreeNode[] = [
  makeNode({ name: "Men", slug: "men", depth: 0 }, [
    makeNode({ name: "Traditional", slug: "traditional", depth: 1 }, [
      makeNode({ name: "Agbada", slug: "agbada", depth: 2 }),
      makeNode({ name: "Dashiki", slug: "dashiki", depth: 2 }),
    ]),
    makeNode({ name: "Casual", slug: "casual", depth: 1 }, [
      makeNode({ name: "Senator", slug: "senator", depth: 2 }),
    ]),
  ]),
  makeNode({ name: "Women", slug: "women", depth: 0 }, [
    makeNode({ name: "Lace", slug: "lace", depth: 1 }),
    makeNode({ name: "Aso-Ebi", slug: "aso-ebi", depth: 1 }),
  ]),
];

describe("findSiblingsInCategoryTree", () => {
  it("returns sibling summaries for a leaf category", () => {
    const siblings = findSiblingsInCategoryTree(nestedTree, "agbada");

    expect(siblings.map((item) => item.slug)).toEqual(["dashiki"]);
    expect(siblings[0]).not.toHaveProperty("children");
  });

  it("returns all siblings under the same parent for a shallow leaf", () => {
    const siblings = findSiblingsInCategoryTree(nestedTree, "lace");

    expect(siblings.map((item) => item.slug)).toEqual(["aso-ebi"]);
  });

  it("returns an empty array for a root department slug", () => {
    expect(findSiblingsInCategoryTree(nestedTree, "men")).toEqual([]);
  });

  it("returns an empty array when the slug is missing from the tree", () => {
    expect(findSiblingsInCategoryTree(nestedTree, "missing-slug")).toEqual([]);
  });

  it("returns an empty array for an empty tree", () => {
    expect(findSiblingsInCategoryTree([], "agbada")).toEqual([]);
  });

  it("returns an empty array when the tree is undefined", () => {
    expect(findSiblingsInCategoryTree(undefined, "agbada")).toEqual([]);
  });

  it("returns an empty array for a blank slug", () => {
    expect(findSiblingsInCategoryTree(nestedTree, "")).toEqual([]);
  });

  it("resolves siblings in a deeply nested tree", () => {
    const siblings = findSiblingsInCategoryTree(nestedTree, "senator");

    expect(siblings).toEqual([]);
  });

  it("returns multiple siblings excluding the current leaf", () => {
    const siblings = findSiblingsInCategoryTree(nestedTree, "aso-ebi");

    expect(siblings.map((item) => item.slug)).toEqual(["lace"]);
  });
});
