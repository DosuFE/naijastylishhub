import type { CategoryPublicSummary, CategoryTreeNode } from "@/types/catalog";

function toCategorySummary(node: CategoryTreeNode): CategoryPublicSummary {
  const { children: _children, ...summary } = node;

  return summary;
}

/**
 * Returns sibling categories for a leaf slug from the hydrated category tree.
 * Excludes the leaf itself. Returns an empty array when the slug is missing,
 * the tree is empty, or the leaf is a root node with no parent.
 */
export function findSiblingsInCategoryTree(
  tree: CategoryTreeNode[] | undefined,
  leafSlug: string,
): CategoryPublicSummary[] {
  if (!tree?.length || !leafSlug) {
    return [];
  }

  function walk(
    nodes: CategoryTreeNode[],
    parent: CategoryTreeNode | null,
  ): CategoryPublicSummary[] | null {
    for (const node of nodes) {
      if (node.slug === leafSlug) {
        if (!parent) {
          return [];
        }

        return parent.children
          .filter((child) => child.slug !== leafSlug)
          .map(toCategorySummary);
      }

      const found = walk(node.children, node);

      if (found !== null) {
        return found;
      }
    }

    return null;
  }

  return walk(tree, null) ?? [];
}
