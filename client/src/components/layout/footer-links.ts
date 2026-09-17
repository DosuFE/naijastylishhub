export type FooterLink = {
  label: string;
  href: string;
  status: "live" | "hidden";
};

export type FooterSection = {
  title: string;
  links: FooterLink[];
};

const ROUTABLE_FOOTER_HREFS = new Set([
  "/",
  "/register",
  "/sell",
  "/c/men",
  "/c/women",
  "/c/unisex",
  "/c/fabrics",
]);

export const footerSections: FooterSection[] = [
  {
    title: "Buy",
    links: [
      { label: "Registration", href: "/register", status: "live" },
      { label: "Today's deals", href: "/deals", status: "hidden" },
      { label: "Buyer protection", href: "/buyer-protection", status: "hidden" },
      { label: "Delivery & tracking", href: "/delivery", status: "hidden" },
      { label: "Returns", href: "/returns", status: "hidden" },
    ],
  },
  {
    title: "Sell",
    links: [
      { label: "Rent store space", href: "/sell", status: "live" },
      { label: "Plans and commission", href: "/sell", status: "live" },
      { label: "Designer dashboard", href: "/account/selling", status: "hidden" },
      { label: "Get verified", href: "/sell/verification", status: "hidden" },
      { label: "Seller guidelines", href: "/sell/guidelines", status: "hidden" },
    ],
  },
  {
    title: "Categories",
    links: [
      { label: "Men", href: "/c/men", status: "live" },
      { label: "Women", href: "/c/women", status: "live" },
      { label: "Unisex", href: "/c/unisex", status: "live" },
      { label: "Fabrics", href: "/c/fabrics", status: "live" },
      { label: "Style meanings", href: "/styles", status: "hidden" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Help centre", href: "/support", status: "hidden" },
      { label: "Open a complaint", href: "/support/complaints", status: "hidden" },
      { label: "Contact us", href: "/support/contact", status: "hidden" },
      { label: "Size guide", href: "/size-guide", status: "hidden" },
      { label: "Report a listing", href: "/support/report", status: "hidden" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", href: "/about", status: "hidden" },
      { label: "Careers", href: "/careers", status: "hidden" },
      { label: "Terms of service", href: "/legal/terms", status: "hidden" },
      { label: "Privacy policy", href: "/legal/privacy", status: "hidden" },
      { label: "Cookie settings", href: "/legal/cookies", status: "hidden" },
    ],
  },
];

export function isRoutableFooterHref(href: string): boolean {
  return ROUTABLE_FOOTER_HREFS.has(href);
}

export function getVisibleFooterSections(): FooterSection[] {
  return footerSections.map((section) => ({
    title: section.title,
    links: section.links
      .filter((link) => link.status === "live")
      .map(({ label, href, status }) => ({ label, href, status })),
  }));
}

export function getVisibleFooterLinks(): FooterLink[] {
  return getVisibleFooterSections().flatMap((section) => section.links);
}
