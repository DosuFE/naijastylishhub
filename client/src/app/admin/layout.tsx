import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminRouteGuard } from "@/features/admin/components/admin-route-guard";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Admin",
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AdminRouteGuard>
      <AdminShell>{children}</AdminShell>
    </AdminRouteGuard>
  );
}
