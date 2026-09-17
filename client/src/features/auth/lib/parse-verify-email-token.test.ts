import { describe, expect, it } from "vitest";

import { parseVerifyEmailToken } from "@/features/auth/lib/parse-verify-email-token";

describe("parseVerifyEmailToken", () => {
  it("returns null when token is missing", () => {
    expect(parseVerifyEmailToken(null)).toBeNull();
    expect(parseVerifyEmailToken(undefined)).toBeNull();
  });

  it("returns null when token is blank after trim", () => {
    expect(parseVerifyEmailToken("")).toBeNull();
    expect(parseVerifyEmailToken("   ")).toBeNull();
  });

  it("returns the trimmed token string", () => {
    expect(parseVerifyEmailToken("  secret-token  ")).toBe("secret-token");
  });

  it("uses the first value when token is an array", () => {
    expect(parseVerifyEmailToken([" first ", "second"])).toBe("first");
  });
});
