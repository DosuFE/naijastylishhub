import { describe, expect, it } from "vitest";

import {
  isAuthenticatedFromAccessToken,
  shouldAttemptAuthRestoration,
} from "@/features/auth/lib/auth-session-state";

describe("shouldAttemptAuthRestoration", () => {
  it("attempts restoration when access token is missing but refresh token persisted", () => {
    expect(shouldAttemptAuthRestoration(null, true)).toBe(true);
  });

  it("skips restoration when access token is already present", () => {
    expect(shouldAttemptAuthRestoration("access-token", true)).toBe(false);
  });

  it("skips restoration when no refresh token is available", () => {
    expect(shouldAttemptAuthRestoration(null, false)).toBe(false);
  });
});

describe("isAuthenticatedFromAccessToken", () => {
  it("treats access token presence as authenticated", () => {
    expect(isAuthenticatedFromAccessToken("access-token")).toBe(true);
    expect(isAuthenticatedFromAccessToken(null)).toBe(false);
  });
});
