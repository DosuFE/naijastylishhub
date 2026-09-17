import { catalogRoutes } from "@/config/catalog-routes";
import type { CategoryTreeNode } from "@/types/catalog";

/** Static marketplace destinations — not part of the category tree API. */
export const STATIC_MARKETPLACE_NAV = [
  { label: "Brands", href: catalogRoutes.brands },
  { label: "Designers", href: catalogRoutes.designers },
  { label: "Sell with us", href: "/sell" },
] as const;

/**
 * Highlighted category slugs mirrored from the legacy hardcoded nav strip.
 * Only included when the API tree contains the slug.
 */
export const HIGHLIGHT_CATEGORY_SLUGS = [
  "agbada",
  "lace",
  "aso-ebi",
  "wedding-gowns",
  "fabrics",
] as const;

export interface CategoryNavItem {
  label: string;
  href: string;
}

const HIGHLIGHT_LABELS: Partial<Record<(typeof HIGHLIGHT_CATEGORY_SLUGS)[number], string>> = {
  "wedding-gowns": "Wedding",
};

export function flattenCategoryTree(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  return nodes.flatMap((node) => [node, ...flattenCategoryTree(node.children)]);
}

/** Minimal nav shown while loading or when the category tree is unavailable. */
export function buildFallbackCategoryNavItems(): CategoryNavItem[] {
  return [
    { label: "All categories", href: catalogRoutes.categories },
    ...STATIC_MARKETPLACE_NAV.map((item) => ({ ...item })),
  ];
}

export function buildCategoryNavItems(tree: CategoryTreeNode[]): CategoryNavItem[] {
  if (tree.length === 0) {
    return buildFallbackCategoryNavItems();
  }

  const items: CategoryNavItem[] = [
    { label: "All categories", href: catalogRoutes.categories },
  ];
  const seenHrefs = new Set(items.map((item) => item.href));

  for (const root of tree) {
    const href = catalogRoutes.category(root.slug);
    if (seenHrefs.has(href)) {
      continue;
    }

    items.push({ label: root.name, href });
    seenHrefs.add(href);
  }

  const bySlug = new Map(
    flattenCategoryTree(tree).map((node) => [node.slug, node]),
  );

  for (const slug of HIGHLIGHT_CATEGORY_SLUGS) {
    const node = bySlug.get(slug);
    if (!node) {
      continue;
    }

    const href = catalogRoutes.category(node.slug);
    if (seenHrefs.has(href)) {
      continue;
    }

    items.push({
      label: HIGHLIGHT_LABELS[slug] ?? node.name,
      href,
    });
    seenHrefs.add(href);
  }

  for (const link of STATIC_MARKETPLACE_NAV) {
    items.push({ ...link });
  }

  return items;
}
