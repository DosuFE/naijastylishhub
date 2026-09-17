import { describe, expect, it } from "vitest";

import {
  isAuthenticatedFromAccessToken,
  shouldClearAuthQueriesOnTransition,
} from "@/features/auth/lib/auth-session-state";

describe("isAuthenticatedFromAccessToken", () => {
  it("returns false when the access token is missing", () => {
    expect(isAuthenticatedFromAccessToken(null)).toBe(false);
    expect(isAuthenticatedFromAccessToken(undefined)).toBe(false);
    expect(isAuthenticatedFromAccessToken("")).toBe(false);
  });

  it("returns true when an access token is present", () => {
    expect(isAuthenticatedFromAccessToken("access-token")).toBe(true);
  });
});

describe("shouldClearAuthQueriesOnTransition", () => {
  it("clears auth queries only when transitioning from authenticated to guest", () => {
    expect(shouldClearAuthQueriesOnTransition(true, false)).toBe(true);
  });

  it("does not clear when staying authenticated", () => {
    expect(shouldClearAuthQueriesOnTransition(true, true)).toBe(false);
  });

  it("does not clear when staying signed out", () => {
    expect(shouldClearAuthQueriesOnTransition(false, false)).toBe(false);
  });

  it("does not clear on initial sign-in", () => {
    expect(shouldClearAuthQueriesOnTransition(false, true)).toBe(false);
  });
});
