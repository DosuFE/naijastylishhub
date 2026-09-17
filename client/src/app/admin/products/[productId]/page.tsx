import type { Metadata } from "next";

import { AdminProductDetailContent } from "@/features/admin/products/components/admin-product-detail-content";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Edit product",
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = await params;

  return <AdminProductDetailContent productId={productId} />;
}
