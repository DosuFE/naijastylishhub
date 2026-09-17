import { catalogRoutes } from "@/config/catalog-routes";
import {
  buildCategoryNavItems,
  buildFallbackCategoryNavItems,
  STATIC_MARKETPLACE_NAV,
  type CategoryNavItem,
} from "@/components/layout/category-nav-items";
import {
  buildTopBarMarketplaceLinks,
  type TopBarLink,
} from "@/components/layout/top-bar-links";
import type { CategoryTreeNode } from "@/types/catalog";
import type { HeaderAuthPresentation } from "@/features/auth/lib/profile-display";

export interface MobileNavLink {
  label: string;
  href: string;
  emphasis?: boolean;
}

export interface MobileQuickAction {
  label: string;
  href: string;
}

export interface MobileNavSections {
  browse: MobileNavLink[];
  marketplace: MobileNavLink[];
  quickActions: MobileQuickAction[];
}

const STATIC_MARKETPLACE_HREFS = new Set<string>(
  STATIC_MARKETPLACE_NAV.map((item) => item.href),
);

export function buildBrowseNavLinks(input: {
  tree: CategoryTreeNode[] | undefined;
  isLoading: boolean;
  isError: boolean;
}): MobileNavLink[] {
  const items =
    input.isLoading || input.isError || !input.tree?.length
      ? buildFallbackCategoryNavItems()
      : buildCategoryNavItems(input.tree);

  return items
    .filter((item) => !STATIC_MARKETPLACE_HREFS.has(item.href))
    .map(toMobileNavLink);
}

export function buildMarketplaceNavLinks(): MobileNavLink[] {
  return buildTopBarMarketplaceLinks().map(toMobileNavLink);
}

export function buildQuickActionLinks(): MobileQuickAction[] {
  return [
    { label: "Cart", href: "/cart" },
    { label: "Search", href: catalogRoutes.search() },
  ];
}

function toMobileNavLink(link: CategoryNavItem | TopBarLink): MobileNavLink {
  return {
    label: link.label,
    href: link.href,
    emphasis: "emphasis" in link ? link.emphasis : undefined,
  };
}

export function buildMobileNavSections(input: {
  tree: CategoryTreeNode[] | undefined;
  isLoading: boolean;
  isError: boolean;
}): MobileNavSections {
  const browse = dedupeLinksByHref(buildBrowseNavLinks(input));
  const marketplace = dedupeLinksByHref(buildMarketplaceNavLinks());
  const browseHrefs = new Set(browse.map((item) => item.href));

  return {
    browse,
    marketplace: marketplace.filter((item) => !browseHrefs.has(item.href)),
    quickActions: buildQuickActionLinks(),
  };
}

export function dedupeLinksByHref<T extends { href: string }>(links: T[]): T[] {
  const seen = new Set<string>();

  return links.filter((link) => {
    if (seen.has(link.href)) {
      return false;
    }

    seen.add(link.href);
    return true;
  });
}

export function resolveMobileNavAuthLabels(presentation: HeaderAuthPresentation): {
  primaryLabel: string;
  secondaryLabel: string | null;
} {
  switch (presentation.kind) {
    case "authenticated-profile":
      return {
        primaryLabel: presentation.displayName,
        secondaryLabel: presentation.email,
      };
    case "authenticated-fallback":
      return {
        primaryLabel: "Signed in",
        secondaryLabel: "Your account details are temporarily unavailable.",
      };
    case "authenticated-loading":
      return {
        primaryLabel: "Loading account…",
        secondaryLabel: null,
      };
    default:
      return {
        primaryLabel: "Account",
        secondaryLabel: null,
      };
  }
}
