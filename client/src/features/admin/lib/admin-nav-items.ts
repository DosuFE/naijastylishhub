import type { LucideIcon } from "lucide-react";
import { LayoutDashboard, Package, ShoppingBag } from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** Primary admin landing route — dashboard lives at `/admin`. */
export const ADMIN_DASHBOARD_PATH = "/admin";

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { href: ADMIN_DASHBOARD_PATH, label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
];

export function isAdminNavActive(pathname: string, href: string): boolean {
  if (href === ADMIN_DASHBOARD_PATH) {
    return pathname === ADMIN_DASHBOARD_PATH;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
