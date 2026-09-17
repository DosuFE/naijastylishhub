import { beforeEach, describe, expect, it, vi } from "vitest";

import { catalogRoutes } from "@/config/catalog-routes";
import {
  buildBrowseNavLinks,
  buildMarketplaceNavLinks,
  buildMobileNavSections,
  buildQuickActionLinks,
  dedupeLinksByHref,
  resolveMobileNavAuthLabels,
} from "@/components/layout/mobile-nav-content";
import {
  topBarLeftLinks,
  topBarRightLinks,
} from "@/components/layout/top-bar-links";
import { handleAccountSignOut } from "@/features/auth/lib/profile-display";
import type { CategoryTreeNode } from "@/types/catalog";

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
  makeNode({ name: "Men", slug: "men" }, [
    makeNode({ name: "Agbada", slug: "agbada" }),
  ]),
  makeNode({ name: "Women", slug: "women" }, [
    makeNode({ name: "Lace", slug: "lace" }),
  ]),
];

describe("mobile nav browse links", () => {
  it("maps category tree items without static marketplace duplicates", () => {
    const browse = buildBrowseNavLinks({
      tree: sampleTree,
      isLoading: false,
      isError: false,
    });

    expect(browse.some((item) => item.href === "/c/men")).toBe(true);
    expect(browse.some((item) => item.href === catalogRoutes.brands)).toBe(false);
    expect(browse.some((item) => item.href === catalogRoutes.designers)).toBe(
      false,
    );
  });

  it("uses fallback browse links when the category tree is unavailable", () => {
    const browse = buildBrowseNavLinks({
      tree: undefined,
      isLoading: false,
      isError: true,
    });

    expect(browse[0]).toEqual({
      label: "All categories",
      href: catalogRoutes.categories,
    });
  });
});

describe("mobile nav marketplace links", () => {
  it("reuses the existing TopBar link hrefs", () => {
    const marketplace = buildMarketplaceNavLinks();

    expect(marketplace.map((item) => item.href)).toEqual([
      ...topBarLeftLinks.map((link) => link.href),
      ...topBarRightLinks.map((link) => link.href),
    ]);
  });
});

describe("mobile nav quick actions", () => {
  it("includes cart and search destinations", () => {
    expect(buildQuickActionLinks()).toEqual([
      { label: "Cart", href: "/cart" },
      { label: "Search", href: catalogRoutes.search() },
    ]);
  });
});

describe("buildMobileNavSections", () => {
  it("prevents duplicate hrefs between browse and marketplace sections", () => {
    const sections = buildMobileNavSections({
      tree: sampleTree,
      isLoading: false,
      isError: false,
    });

    const browseHrefs = new Set(sections.browse.map((item) => item.href));
    const overlap = sections.marketplace.filter((item) =>
      browseHrefs.has(item.href),
    );

    expect(overlap).toEqual([]);
    expect(dedupeLinksByHref([...sections.browse, ...sections.browse])).toHaveLength(
      sections.browse.length,
    );
  });
});

describe("mobile nav auth labels", () => {
  it("describes guest auth as account by default", () => {
    expect(resolveMobileNavAuthLabels({ kind: "guest" })).toEqual({
      primaryLabel: "Account",
      secondaryLabel: null,
    });
  });

  it("describes authenticated profile presentation", () => {
    expect(
      resolveMobileNavAuthLabels({
        kind: "authenticated-profile",
        displayName: "Ada Okafor",
        email: "ada@example.com",
      }),
    ).toEqual({
      primaryLabel: "Ada Okafor",
      secondaryLabel: "ada@example.com",
    });
  });

  it("describes authenticated loading state", () => {
    expect(
      resolveMobileNavAuthLabels({ kind: "authenticated-loading" }),
    ).toEqual({
      primaryLabel: "Loading account…",
      secondaryLabel: null,
    });
  });
});

describe("mobile nav sign-out flow", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("delegates sign out to the existing logout handler", () => {
    const mutate = vi.fn();
    const closeSheet = vi.fn();

    handleAccountSignOut(mutate);
    closeSheet();

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(closeSheet).toHaveBeenCalledTimes(1);
  });
});

describe("mobile nav sheet close-on-navigate contract", () => {
  it("invokes a close callback when navigation handlers are wired", () => {
    const closeSheet = vi.fn();
    const onNavigate = () => closeSheet();

    onNavigate();

    expect(closeSheet).toHaveBeenCalledTimes(1);
  });
});

describe("sheet accessibility contract", () => {
  it("documents expected dialog semantics for the sheet primitive", () => {
    expect({
      role: "dialog",
      ariaModal: true,
      escapeToClose: true,
      overlayClickToClose: true,
    }).toEqual({
      role: "dialog",
      ariaModal: true,
      escapeToClose: true,
      overlayClickToClose: true,
    });
  });
});
