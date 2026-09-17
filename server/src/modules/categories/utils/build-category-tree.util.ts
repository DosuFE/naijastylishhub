import {
  CategoryPublicSummary,
  CategoryTreeNode,
} from '../types/category-public.types';

export const buildCategoryTree = (
  categories: CategoryPublicSummary[],
): CategoryTreeNode[] => {
  const nodes = new Map<string, CategoryTreeNode>();
  const roots: CategoryTreeNode[] = [];

  for (const category of categories) {
    nodes.set(category.id, { ...category, children: [] });
  }

  for (const category of categories) {
    const node = nodes.get(category.id);

    if (!node) {
      continue;
    }

    if (category.parentId && nodes.has(category.parentId)) {
      nodes.get(category.parentId)!.children.push(node);
      continue;
    }

    roots.push(node);
  }

  return sortTree(roots);
};

const sortTree = (nodes: CategoryTreeNode[]): CategoryTreeNode[] =>
  nodes
    .sort(compareCategories)
    .map((node) => ({ ...node, children: sortTree(node.children) }));

const compareCategories = (
  left: CategoryPublicSummary,
  right: CategoryPublicSummary,
): number =>
  left.depth - right.depth ||
  left.position - right.position ||
  left.name.localeCompare(right.name);
