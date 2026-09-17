import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthRouteGuard } from "@/features/auth/components/auth-route-guard";
import { OrdersPageContent } from "@/features/orders/components/orders-page-content";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Your orders",
  description: `View your ${siteConfig.name} order history.`,
  alternates: { canonical: `${siteConfig.url}/orders` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function OrdersPage() {
  return (
    <AuthRouteGuard>
      <Suspense fallback={null}>
        <OrdersPageContent />
      </Suspense>
    </AuthRouteGuard>
  );
}
