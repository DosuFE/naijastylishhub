import { catalogRoutes } from "@/config/catalog-routes";

export interface TopBarLink {
  label: string;
  href: string;
  emphasis?: boolean;
}

export type TopBarLinkConfig = TopBarLink & {
  status: "live" | "hidden";
};

export const NEW_IN_SEARCH_HREF = catalogRoutes.search({
  sortBy: "createdAt",
  sortOrder: "DESC",
});

const ROUTABLE_TOP_BAR_HREFS = new Set([
  NEW_IN_SEARCH_HREF,
  "/brands",
  "/designers",
  "/sell",
]);

const topBarLeftLinkConfig: TopBarLinkConfig[] = [
  { label: "New in", href: NEW_IN_SEARCH_HREF, status: "live" },
  { label: "Brands", href: "/brands", status: "live" },
  { label: "Designers", href: "/designers", status: "live" },
  { label: "Style meanings", href: "/styles", status: "hidden" },
  { label: "Help & contact", href: "/support", status: "hidden" },
];

const topBarRightLinkConfig: TopBarLinkConfig[] = [
  { label: "Sell with us", href: "/sell", emphasis: true, status: "live" },
  { label: "Wishlist", href: "/account/wishlist", status: "hidden" },
  { label: "My Hub", href: "/account", status: "hidden" },
];

function toVisibleTopBarLink(link: TopBarLinkConfig): TopBarLink {
  return {
    label: link.label,
    href: link.href,
    ...(link.emphasis ? { emphasis: link.emphasis } : {}),
  };
}

export function getVisibleTopBarLeftLinks(): TopBarLink[] {
  return topBarLeftLinkConfig
    .filter((link) => link.status === "live")
    .map(toVisibleTopBarLink);
}

export function getVisibleTopBarRightLinks(): TopBarLink[] {
  return topBarRightLinkConfig
    .filter((link) => link.status === "live")
    .map(toVisibleTopBarLink);
}

export function isRoutableTopBarHref(href: string): boolean {
  return ROUTABLE_TOP_BAR_HREFS.has(href);
}

/** Full TopBar link config, including hidden entries kept for future restoration. */
export const topBarLinkConfig = {
  left: topBarLeftLinkConfig,
  right: topBarRightLinkConfig,
} as const;

/** Secondary navigation links shown in the desktop TopBar (lg+). */
export const topBarLeftLinks: TopBarLink[] = getVisibleTopBarLeftLinks();

/** Account shortcuts shown in the desktop TopBar. */
export const topBarRightLinks: TopBarLink[] = getVisibleTopBarRightLinks();

export function buildTopBarMarketplaceLinks(): TopBarLink[] {
  const seen = new Set<string>();
  const links: TopBarLink[] = [];

  for (const link of [...topBarLeftLinks, ...topBarRightLinks]) {
    if (seen.has(link.href)) {
      continue;
    }

    seen.add(link.href);
    links.push(link);
  }

  return links;
}
