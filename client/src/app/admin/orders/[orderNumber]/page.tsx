import type { Metadata } from "next";

import { AdminOrderDetailContent } from "@/features/admin/orders/components/admin-order-detail-content";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Admin order details",
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  return <AdminOrderDetailContent orderNumber={orderNumber} />;
}
