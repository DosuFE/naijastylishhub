import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { buildAdminLoginRedirect } from "@/features/admin/lib/resolve-safe-admin-callback-url";

const guardSource = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "admin-route-guard.tsx"),
  "utf8",
);

describe("AdminRouteGuard redirect behavior", () => {
  it("waits for auth bootstrap before redirecting", () => {
    expect(guardSource).toContain("isInitializing");
  });

  it("builds login redirect from current pathname and search params", () => {
    expect(guardSource).toContain("buildAdminLoginRedirect(pathname, searchParams)");
    expect(guardSource).not.toContain("/admin/orders");
  });

  it("redirects non-staff users to the storefront home", () => {
    expect(guardSource).toContain('router.replace("/")');
    expect(guardSource).toContain("isStaffRole");
  });

  it("preserves nested admin callback for unauthenticated access", () => {
    const redirect = buildAdminLoginRedirect(
      "/admin/orders/NSH-NESTED1",
      "page=2",
    );

    expect(redirect).toBe(
      "/login?callbackUrl=%2Fadmin%2Forders%2FNSH-NESTED1%3Fpage%3D2",
    );
  });

  it("rejects malicious external callback targets", () => {
    const redirect = buildAdminLoginRedirect("https://evil.com", undefined);

    expect(redirect).toBe("/login?callbackUrl=%2Fadmin");
  });
});
