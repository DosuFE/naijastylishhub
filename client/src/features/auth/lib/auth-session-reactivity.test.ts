import { beforeEach, describe, expect, it, vi } from "vitest";

import { isAuthenticatedFromAccessToken } from "@/features/auth/lib/auth-session-state";
import { tokenStore } from "@/lib/token-store";

describe("tokenStore subscription semantics for auth reactivity", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });
    tokenStore.clear();
  });

  it("notifies subscribers when a session is established", () => {
    const listener = vi.fn();
    const unsubscribe = tokenStore.subscribe(listener);

    tokenStore.setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });

    expect(listener).toHaveBeenCalledWith("access-token");
    expect(isAuthenticatedFromAccessToken(tokenStore.getAccessToken())).toBe(
      true,
    );

    unsubscribe();
  });

  it("notifies subscribers when the session is cleared", () => {
    tokenStore.setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });

    const listener = vi.fn();
    const unsubscribe = tokenStore.subscribe(listener);

    tokenStore.clear();

    expect(listener).toHaveBeenCalledWith(null);
    expect(isAuthenticatedFromAccessToken(tokenStore.getAccessToken())).toBe(
      false,
    );

    unsubscribe();
  });

  it("supports useSyncExternalStore-style subscribe callbacks", () => {
    const onStoreChange = vi.fn();
    const unsubscribe = tokenStore.subscribe(() => {
      onStoreChange();
    });

    tokenStore.setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });
    tokenStore.clear();

    expect(onStoreChange).toHaveBeenCalledTimes(2);

    unsubscribe();
  });
});
