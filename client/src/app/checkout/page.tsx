import type { Metadata } from "next";

import { AuthRouteGuard } from "@/features/auth/components/auth-route-guard";
import { CheckoutPageContent } from "@/features/checkout/components/checkout-page-content";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Checkout",
  description: `Complete your ${siteConfig.name} order.`,
  alternates: { canonical: `${siteConfig.url}/checkout` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function CheckoutPage() {
  return (
    <AuthRouteGuard>
      <CheckoutPageContent />
    </AuthRouteGuard>
  );
}
