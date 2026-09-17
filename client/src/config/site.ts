import { BRAND_COLOR } from "./brand";

export const siteConfig = {
  name: "NaijaStyleHub",
  shortName: "NSH",
  tagline: "Buy and sell Nigerian fashion.",
  description:
    "Nigeria's fashion marketplace. Buy Agbada, Kaftan, Senator, Ankara, lace, thrift and accessories from sellers nationwide — or list your own market and start selling for free.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "en_NG",
  themeColor: BRAND_COLOR,
  currency: "NGN",
  keywords: [
    "Nigerian fashion",
    "Agbada",
    "Kaftan",
    "Senator wear",
    "Ankara",
    "Aso Ebi",
    "lace",
    "native wear",
    "Nigerian designers",
    "online fashion Nigeria",
  ],
} as const;

/** Top-level shop navigation, mirroring the category tree on the API. */
export const primaryNavigation = [
  { label: "Men", href: "/products/men" },
  { label: "Women", href: "/products/women" },
  { label: "Traditional", href: "/products/traditional" },
  { label: "Ready to Wear", href: "/products/ready-to-wear" },
  { label: "Accessories", href: "/products/accessories" },
  { label: "Designers", href: "/designers" },
] as const;
