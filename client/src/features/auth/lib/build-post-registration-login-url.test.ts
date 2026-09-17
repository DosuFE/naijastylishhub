import { describe, expect, it } from "vitest";

import { buildPostRegistrationLoginUrl } from "@/features/auth/lib/build-post-registration-login-url";
import { resolveRegistrationContext } from "@/features/auth/lib/resolve-registration-context";
import { resolveRegistrationSuccess } from "@/features/auth/lib/resolve-registration-success";
import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";

const buyerContext = {
  intent: null,
  planSlug: null,
  planName: null,
} as const;

describe("buildPostRegistrationLoginUrl", () => {
  it("always includes registered=1 for buyer registration", () => {
    expect(buildPostRegistrationLoginUrl({ context: buyerContext })).toBe(
      "/login?registered=1",
    );
  });

  it("preserves validated sell intent without a plan", () => {
    const context = resolveRegistrationContext({ intent: "sell" });

    expect(buildPostRegistrationLoginUrl({ context })).toBe(
      "/login?registered=1&intent=sell",
    );
  });

  it("preserves validated sell intent and plan", () => {
    const context = resolveRegistrationContext({
      intent: "sell",
      plan: "shop",
    });

    expect(buildPostRegistrationLoginUrl({ context })).toBe(
      "/login?registered=1&intent=sell&plan=shop",
    );
  });

  it("does not include unknown plans from registration context", () => {
    const context = resolveRegistrationContext({
      intent: "sell",
      plan: "premium",
    });

    expect(buildPostRegistrationLoginUrl({ context })).toBe(
      "/login?registered=1&intent=sell",
    );
  });

  it("does not include intent when registration context is buyer-only", () => {
    const context = resolveRegistrationContext({
      intent: "buy",
      plan: "shop",
    });

    expect(buildPostRegistrationLoginUrl({ context })).toBe(
      "/login?registered=1",
    );
  });

  it("preserves a safe callbackUrl", () => {
    expect(
      buildPostRegistrationLoginUrl({
        context: buyerContext,
        callbackUrl: "/cart",
      }),
    ).toBe("/login?registered=1&callbackUrl=%2Fcart");
  });

  it("omits unsafe callback URLs", () => {
    expect(
      buildPostRegistrationLoginUrl({
        context: buyerContext,
        callbackUrl: "https://evil.com",
      }),
    ).toBe("/login?registered=1");

    expect(
      buildPostRegistrationLoginUrl({
        context: buyerContext,
        callbackUrl: "//evil.com",
      }),
    ).toBe("/login?registered=1");
  });

  it("omits default callbackUrl when only / is resolved", () => {
    expect(
      buildPostRegistrationLoginUrl({
        context: buyerContext,
        callbackUrl: "/",
      }),
    ).toBe("/login?registered=1");
  });

  it("combines sell context, plan, and callbackUrl", () => {
    const context = resolveRegistrationContext({
      intent: "sell",
      plan: "stall",
    });

    expect(
      buildPostRegistrationLoginUrl({
        context,
        callbackUrl: "/sell/plans/stall",
      }),
    ).toBe(
      "/login?registered=1&intent=sell&plan=stall&callbackUrl=%2Fsell%2Fplans%2Fstall",
    );
  });

  it("produces login URLs compatible with existing login resolvers", () => {
    const registerParams = {
      intent: "sell",
      plan: "shop",
      callbackUrl: "/cart",
    };
    const context = resolveRegistrationContext(registerParams);
    const loginUrl = buildPostRegistrationLoginUrl({
      context,
      callbackUrl: registerParams.callbackUrl,
    });
    const parsed = new URL(loginUrl, "https://naijastylehub.test");

    expect(resolveRegistrationSuccess(parsed.searchParams.get("registered"))).toBe(
      true,
    );
    expect(
      resolveRegistrationContext({
        intent: parsed.searchParams.get("intent") ?? undefined,
        plan: parsed.searchParams.get("plan") ?? undefined,
      }),
    ).toEqual(context);
    expect(
      resolveSafeCallbackUrl(parsed.searchParams.get("callbackUrl") ?? undefined),
    ).toBe("/cart");
  });
});
