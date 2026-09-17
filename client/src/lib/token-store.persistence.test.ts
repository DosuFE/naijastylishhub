import { beforeEach, describe, expect, it, vi } from "vitest";

import { tokenStore } from "@/lib/token-store";

function createSessionStorageMock() {
  const storage = new Map<string, string>();

  return {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
    removeItem: (key: string) => {
      storage.delete(key);
    },
    clear: () => storage.clear(),
  };
}

describe("tokenStore refresh persistence", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", createSessionStorageMock());
    tokenStore.clear();
  });

  it("persists the refresh token in sessionStorage when a session is established", () => {
    tokenStore.setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });

    expect(globalThis.sessionStorage.getItem("nsh_refresh_session")).toBe("refresh-token");
    expect(tokenStore.getAccessToken()).toBe("access-token");
  });

  it("hydrates the refresh token from sessionStorage after a full navigation", () => {
    globalThis.sessionStorage.setItem("nsh_refresh_session", "stored-refresh-token");

    tokenStore.hydrateRefreshTokenFromStorage();

    expect(tokenStore.getRefreshToken()).toBe("stored-refresh-token");
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(tokenStore.hasPersistedRefreshToken()).toBe(true);
  });

  it("clears persisted refresh tokens on logout", () => {
    tokenStore.setSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
    });

    tokenStore.clear();

    expect(globalThis.sessionStorage.getItem("nsh_refresh_session")).toBeNull();
    expect(tokenStore.hasPersistedRefreshToken()).toBe(false);
  });
});
