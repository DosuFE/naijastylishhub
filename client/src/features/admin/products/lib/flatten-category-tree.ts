import type { CategoryTreeNode } from "@/types/catalog";

export interface FlatCategoryOption {
  id: string;
  label: string;
  depth: number;
}

export function flattenCategoryTree(
  nodes: CategoryTreeNode[],
  depth = 0,
): FlatCategoryOption[] {
  const options: FlatCategoryOption[] = [];

  for (const node of nodes) {
    options.push({
      id: node.id,
      label: node.name,
      depth,
    });

    if (node.children.length) {
      options.push(...flattenCategoryTree(node.children, depth + 1));
    }
  }

  return options;
}
