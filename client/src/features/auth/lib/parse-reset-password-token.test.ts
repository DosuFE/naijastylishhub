import { describe, expect, it } from "vitest";

import { parseResetPasswordToken } from "@/features/auth/lib/parse-reset-password-token";

describe("parseResetPasswordToken", () => {
  it("returns null when token is missing", () => {
    expect(parseResetPasswordToken(null)).toBeNull();
    expect(parseResetPasswordToken(undefined)).toBeNull();
    expect(parseResetPasswordToken("")).toBeNull();
    expect(parseResetPasswordToken("   ")).toBeNull();
  });

  it("returns null when token is too short", () => {
    expect(parseResetPasswordToken("short-token")).toBeNull();
  });

  it("returns null when token is too long", () => {
    expect(parseResetPasswordToken("a".repeat(129))).toBeNull();
  });

  it("returns the trimmed token when valid", () => {
    const token = "a".repeat(32);

    expect(parseResetPasswordToken(`  ${token}  `)).toBe(token);
    expect(parseResetPasswordToken([token])).toBe(token);
  });
});
