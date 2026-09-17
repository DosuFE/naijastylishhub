import { describe, expect, it } from "vitest";

import {
  buildIntendedCallbackPath,
  buildProtectedRouteLoginRedirect,
  shouldRedirectUnauthenticatedRoute,
  shouldRenderAuthRouteGuardContent,
} from "@/features/auth/lib/build-protected-route-login-redirect";

function callbackFromLoginRedirect(redirect: string | null): string | null {
  if (!redirect) {
    return null;
  }

  const url = new URL(redirect, "http://localhost");
  return url.searchParams.get("callbackUrl");
}

describe("shouldRenderAuthRouteGuardContent", () => {
  it("renders children for authenticated users after initialization", () => {
    expect(shouldRenderAuthRouteGuardContent(true, false)).toBe(true);
  });

  it("blocks protected content for guests", () => {
    expect(shouldRenderAuthRouteGuardContent(false, false)).toBe(false);
  });

  it("blocks protected content while auth restoration is in progress", () => {
    expect(shouldRenderAuthRouteGuardContent(false, true)).toBe(false);
  });
});

describe("shouldRedirectUnauthenticatedRoute", () => {
  it("does not redirect while auth restoration is in progress", () => {
    expect(shouldRedirectUnauthenticatedRoute(false, true)).toBe(false);
  });

  it("redirects guests after initialization completes", () => {
    expect(shouldRedirectUnauthenticatedRoute(false, false)).toBe(true);
  });
});

describe("buildProtectedRouteLoginRedirect", () => {
  it("redirects guests to login with the intended account path", () => {
    const redirect = buildProtectedRouteLoginRedirect("/account");

    expect(redirect).toBe("/login?callbackUrl=%2Faccount");
    expect(callbackFromLoginRedirect(redirect)).toBe("/account");
  });

  it("redirects nested account paths with encoded callbackUrl", () => {
    const redirect = buildProtectedRouteLoginRedirect("/account/wishlist");

    expect(redirect).toBe("/login?callbackUrl=%2Faccount%2Fwishlist");
    expect(callbackFromLoginRedirect(redirect)).toBe("/account/wishlist");
  });

  it("preserves safe internal query strings in callbackUrl", () => {
    const redirect = buildProtectedRouteLoginRedirect(
      "/account/wishlist",
      "sort=new",
    );

    expect(callbackFromLoginRedirect(redirect)).toBe(
      "/account/wishlist?sort=new",
    );
  });

  it("rejects external callback destinations", () => {
    const redirect = buildProtectedRouteLoginRedirect("https://evil.example");

    expect(redirect).toBe("/login");
    expect(callbackFromLoginRedirect(redirect)).toBeNull();
  });

  it("rejects protocol-relative callback destinations", () => {
    const redirect = buildProtectedRouteLoginRedirect("//evil.example");

    expect(redirect).toBe("/login");
    expect(callbackFromLoginRedirect(redirect)).toBeNull();
  });

  it("rejects unsafe query strings that embed external URLs", () => {
    const redirect = buildProtectedRouteLoginRedirect(
      "/account",
      "next=https://evil.example",
    );

    expect(redirect).toBe("/login");
    expect(callbackFromLoginRedirect(redirect)).toBeNull();
  });

  it("does not redirect from auth entry routes to avoid loops", () => {
    expect(buildProtectedRouteLoginRedirect("/login")).toBeNull();
    expect(buildProtectedRouteLoginRedirect("/register")).toBeNull();
    expect(buildProtectedRouteLoginRedirect("/forgot-password")).toBeNull();
    expect(buildProtectedRouteLoginRedirect("/reset-password")).toBeNull();
    expect(buildProtectedRouteLoginRedirect("/verify-email")).toBeNull();
    expect(
      buildProtectedRouteLoginRedirect("/login", "callbackUrl=%2Faccount"),
    ).toBeNull();
  });

  it("preserves payment callback context in callbackUrl", () => {
    const redirect = buildProtectedRouteLoginRedirect(
      "/checkout/payment-callback",
      "reference=NSHPAY-TEST1234",
    );

    expect(callbackFromLoginRedirect(redirect)).toBe(
      "/checkout/payment-callback?reference=NSHPAY-TEST1234",
    );
    expect(redirect).not.toMatch(/accessToken|refreshToken|token=/i);
  });
});

describe("buildIntendedCallbackPath", () => {
  it("combines pathname and search for callback preservation", () => {
    expect(buildIntendedCallbackPath("/account/wishlist", "tab=saved")).toBe(
      "/account/wishlist?tab=saved",
    );
  });
});
