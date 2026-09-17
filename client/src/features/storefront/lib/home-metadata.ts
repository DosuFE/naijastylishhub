import type { Metadata } from "next";

import { siteConfig } from "@/config/site";

export const homePageTitle = `${siteConfig.name} — Buy and sell Nigerian fashion`;

export const homePageDescription =
  "Shop Agbada, Kaftan, Senator, Ankara, lace and accessories from verified Nigerian designers — or list your brand and start selling on Nigeria's fashion marketplace.";

export const homeMetadata: Metadata = {
  title: {
    absolute: homePageTitle,
  },
  description: homePageDescription,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/",
    siteName: siteConfig.name,
    title: homePageTitle,
    description: homePageDescription,
  },
};
