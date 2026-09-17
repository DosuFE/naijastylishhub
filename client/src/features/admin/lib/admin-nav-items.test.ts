import { describe, expect, it } from "vitest";

import {
  ADMIN_DASHBOARD_PATH,
  ADMIN_NAV_ITEMS,
  isAdminNavActive,
} from "@/features/admin/lib/admin-nav-items";

describe("admin navigation", () => {
  it("lists dashboard, products, and orders", () => {
    expect(ADMIN_NAV_ITEMS.map((item) => item.href)).toEqual([
      ADMIN_DASHBOARD_PATH,
      "/admin/products",
      "/admin/orders",
    ]);
  });

  it("highlights dashboard only on exact /admin", () => {
    expect(isAdminNavActive("/admin", ADMIN_DASHBOARD_PATH)).toBe(true);
    expect(isAdminNavActive("/admin/orders", ADMIN_DASHBOARD_PATH)).toBe(false);
  });

  it("highlights nested order routes", () => {
    expect(isAdminNavActive("/admin/orders/NSH-ABC", "/admin/orders")).toBe(true);
  });

  it("highlights nested product routes", () => {
    expect(isAdminNavActive("/admin/products/new", "/admin/products")).toBe(true);
    expect(isAdminNavActive("/admin/products/550e8400-e29b-41d4-a716-446655440000", "/admin/products")).toBe(
      true,
    );
  });
});
