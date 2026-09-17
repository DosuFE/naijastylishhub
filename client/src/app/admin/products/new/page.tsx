import type { Metadata } from "next";

import { AdminProductCreateContent } from "@/features/admin/products/components/admin-product-create-content";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Create product",
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function AdminProductCreatePage() {
  return <AdminProductCreateContent />;
}
