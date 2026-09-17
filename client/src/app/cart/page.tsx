import type { Metadata } from "next";

import { CartPageContent } from "@/features/cart/components/cart-page-content";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Your bag",
  description: `Review items in your ${siteConfig.name} shopping bag.`,
  alternates: { canonical: `${siteConfig.url}/cart` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function CartPage() {
  return <CartPageContent />;
}
