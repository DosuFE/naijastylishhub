import type { Metadata } from "next";

import { AuthRouteGuard } from "@/features/auth/components/auth-route-guard";
import { OrderDetailContent } from "@/features/orders/components/order-detail-content";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Order details",
  description: `View your ${siteConfig.name} order details.`,
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  return (
    <AuthRouteGuard>
      <OrderDetailContent orderNumber={orderNumber} />
    </AuthRouteGuard>
  );
}
