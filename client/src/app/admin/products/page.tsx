import type { Metadata } from "next";

import { AdminProductsPageContent } from "@/features/admin/products/components/admin-products-page-content";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Admin products",
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function AdminProductsPage() {
  return <AdminProductsPageContent />;
}
