import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("payment callback auth recovery wiring", () => {
  it("does not wrap the callback page in AuthRouteGuard", () => {
    const pageSource = readFileSync(
      resolve(
        dirname(fileURLToPath(import.meta.url)),
        "../../../app/checkout/payment-callback/page.tsx",
      ),
      "utf8",
    );

    expect(pageSource).not.toContain("AuthRouteGuard");
    expect(pageSource).toContain("PaymentCallbackShell");
  });

  it("keeps AuthRouteGuard behavior unchanged for normal protected routes", () => {
    const guardSource = readFileSync(
      resolve(
        dirname(fileURLToPath(import.meta.url)),
        "../../auth/components/auth-route-guard.tsx",
      ),
      "utf8",
    );
    const checkoutPageSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../../../app/checkout/page.tsx"),
      "utf8",
    );

    expect(guardSource).toContain("shouldRedirectUnauthenticatedRoute");
    expect(guardSource).toContain("shouldRenderAuthRouteGuardContent");
    expect(checkoutPageSource).toContain("AuthRouteGuard");
  });

  it("mounts callback confirmation while auth bootstrap runs and uses callback-specific auth gating", () => {
    const callbackSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "payment-callback-content.tsx"),
      "utf8",
    );
    const providerSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../../../providers/auth-provider.tsx"),
      "utf8",
    );

    expect(callbackSource).toContain("shouldEnablePaymentStatusPolling");
    expect(callbackSource).toContain("shouldShowPaymentCallbackAuthError");
    expect(callbackSource).toContain("parsePaymentReferenceFromSearchParams");
    expect(callbackSource).toContain("Sign in to confirm your payment");
    expect(callbackSource).not.toMatch(/accessToken|refreshToken/);
    expect(providerSource).toContain("refreshSessionTokens");
    expect(providerSource).toContain("isInitializing");
  });

  it("preserves payment reference context without session tokens in URLs", () => {
    const callbackSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "payment-callback-content.tsx"),
      "utf8",
    );
    const redirectSource = readFileSync(
      resolve(
        dirname(fileURLToPath(import.meta.url)),
        "../../auth/lib/build-protected-route-login-redirect.ts",
      ),
      "utf8",
    );

    expect(callbackSource).toContain("parsePaymentReferenceFromSearchParams");
    expect(callbackSource).toContain("Payment is still being confirmed");
    expect(redirectSource).toContain("resolveSafeCallbackUrl");
  });

  it("relies on the shared refresh deduplication for auth restoration", () => {
    const refreshSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../../../lib/refresh-session.ts"),
      "utf8",
    );
    const apiClientSource = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), "../../../lib/api-client.ts"),
      "utf8",
    );

    expect(refreshSource).toContain("refreshInFlight");
    expect(apiClientSource).toContain("refreshSessionTokens");
    expect(apiClientSource).toContain("status === 401");
  });
});
