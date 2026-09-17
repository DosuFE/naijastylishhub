import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminOrdersPageContent } from "@/features/admin/orders/components/admin-orders-page-content";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Admin orders",
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={null}>
      <AdminOrdersPageContent />
    </Suspense>
  );
}
