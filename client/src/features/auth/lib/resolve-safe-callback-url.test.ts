import { describe, expect, it } from "vitest";

import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";

describe("resolveSafeCallbackUrl", () => {
  it("defaults when callback is missing", () => {
    expect(resolveSafeCallbackUrl(undefined)).toBe("/");
    expect(resolveSafeCallbackUrl("")).toBe("/");
  });

  it("accepts safe internal paths", () => {
    expect(resolveSafeCallbackUrl("/cart")).toBe("/cart");
    expect(resolveSafeCallbackUrl("/sell")).toBe("/sell");
    expect(resolveSafeCallbackUrl("  /account  ")).toBe("/account");
  });

  it("rejects protocol and protocol-relative URLs", () => {
    expect(resolveSafeCallbackUrl("https://example.com")).toBe("/");
    expect(resolveSafeCallbackUrl("//example.com")).toBe("/");
    expect(resolveSafeCallbackUrl("/path/https://evil.com")).toBe("/");
  });

  it("rejects bare paths without a leading slash", () => {
    expect(resolveSafeCallbackUrl("cart")).toBe("/");
  });
});
