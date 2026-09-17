import { describe, expect, it } from "vitest";

import {
  buildAdminLoginRedirect,
  resolveSafeAdminCallbackUrl,
} from "@/features/admin/lib/resolve-safe-admin-callback-url";
import { isStaffRole } from "@/features/admin/lib/staff-roles";

describe("resolveSafeAdminCallbackUrl", () => {
  it("preserves nested admin routes with query strings", () => {
    expect(
      resolveSafeAdminCallbackUrl("/admin/orders/NSH-TEST1234", "status=processing"),
    ).toBe("/admin/orders/NSH-TEST1234?status=processing");
  });

  it("defaults to /admin for unsafe external callbacks", () => {
    expect(resolveSafeAdminCallbackUrl("/login", "callbackUrl=https://evil.com")).toBe(
      "/admin",
    );
    expect(resolveSafeAdminCallbackUrl("//evil.com", undefined)).toBe("/admin");
  });

  it("rejects non-admin internal paths", () => {
    expect(resolveSafeAdminCallbackUrl("/cart", undefined)).toBe("/admin");
    expect(resolveSafeAdminCallbackUrl("/orders", undefined)).toBe("/admin");
  });

  it("builds login redirect with encoded admin callback", () => {
    expect(buildAdminLoginRedirect("/admin/products", undefined)).toBe(
      "/login?callbackUrl=%2Fadmin%2Fproducts",
    );
  });
});

describe("admin staff access (guard policy)", () => {
  it("allows ADMIN and SUPER_ADMIN", () => {
    expect(isStaffRole("admin")).toBe(true);
    expect(isStaffRole("super_admin")).toBe(true);
  });

  it("denies CUSTOMER and DESIGNER", () => {
    expect(isStaffRole("customer")).toBe(false);
    expect(isStaffRole("designer")).toBe(false);
  });

  it("denies missing role", () => {
    expect(isStaffRole(null)).toBe(false);
    expect(isStaffRole(undefined)).toBe(false);
  });
});
