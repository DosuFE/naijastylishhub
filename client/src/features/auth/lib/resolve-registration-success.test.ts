import { describe, expect, it } from "vitest";

import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";
import { resolveRegistrationSuccess } from "@/features/auth/lib/resolve-registration-success";

describe("resolveRegistrationSuccess", () => {
  it("shows success only for registered=1", () => {
    expect(resolveRegistrationSuccess("1")).toBe(true);
  });

  it("does not show success when registered is absent", () => {
    expect(resolveRegistrationSuccess(undefined)).toBe(false);
  });

  it("does not treat registered=0 as success", () => {
    expect(resolveRegistrationSuccess("0")).toBe(false);
  });

  it("does not treat arbitrary registered values as success", () => {
    expect(resolveRegistrationSuccess("true")).toBe(false);
    expect(resolveRegistrationSuccess("yes")).toBe(false);
  });
});

describe("login search params", () => {
  it("supports registered success alongside safe callbackUrl", () => {
    const params = { registered: "1", callbackUrl: "/cart" };

    expect(resolveRegistrationSuccess(params.registered)).toBe(true);
    expect(resolveSafeCallbackUrl(params.callbackUrl)).toBe("/cart");
  });

  it("keeps callbackUrl safe when registered is absent", () => {
    expect(resolveSafeCallbackUrl("//evil.com")).toBe("/");
    expect(resolveRegistrationSuccess(undefined)).toBe(false);
  });
});
