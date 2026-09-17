import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { refreshSessionTokens } from "@/lib/refresh-session";
import { tokenStore } from "@/lib/token-store";

vi.mock("axios", () => ({
  default: {
    post: vi.fn(),
  },
}));

vi.mock("@/lib/env", () => ({
  env: { NEXT_PUBLIC_API_URL: "http://localhost:3001" },
}));

const mockedAxiosPost = vi.mocked(axios.post);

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
  };
}

describe("refreshSessionTokens", () => {
  beforeEach(() => {
    tokenStore.clear();
    mockedAxiosPost.mockReset();
    vi.stubGlobal("sessionStorage", createSessionStorageMock());
  });

  it("restores the session from a persisted refresh token", async () => {
    globalThis.sessionStorage.setItem("nsh_refresh_session", "refresh-token");
    tokenStore.hydrateRefreshTokenFromStorage();

    mockedAxiosPost.mockResolvedValue({
      data: {
        data: {
          user: {
            id: "user-1",
            firstName: "Ada",
            lastName: "Okafor",
            email: "buyer@example.com",
            role: "customer",
            avatarUrl: null,
            isEmailVerified: true,
          },
          accessToken: "new-access",
          refreshToken: "new-refresh",
          expiresIn: 900,
          tokenType: "Bearer",
        },
      },
    });

    const session = await refreshSessionTokens();

    expect(mockedAxiosPost).toHaveBeenCalledWith(
      "http://localhost:3001/auth/refresh",
      { refreshToken: "refresh-token" },
      { withCredentials: true },
    );
    expect(session.accessToken).toBe("new-access");
    expect(tokenStore.getAccessToken()).toBe("new-access");
    expect(tokenStore.getRefreshToken()).toBe("new-refresh");
  });

  it("deduplicates concurrent refresh attempts", async () => {
    tokenStore.setSession({
      accessToken: "old-access",
      refreshToken: "refresh-token",
    });

    mockedAxiosPost.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            resolve({
              data: {
                data: {
                  user: {
                    id: "user-1",
                    firstName: "Ada",
                    lastName: "Okafor",
                    email: "buyer@example.com",
                    role: "customer",
                    avatarUrl: null,
                    isEmailVerified: true,
                  },
                  accessToken: "new-access",
                  refreshToken: "new-refresh",
                  expiresIn: 900,
                  tokenType: "Bearer",
                },
              },
            });
          }, 20);
        }),
    );

    await Promise.all([refreshSessionTokens(), refreshSessionTokens()]);

    expect(mockedAxiosPost).toHaveBeenCalledTimes(1);
  });

  it("fails when no refresh token is available", async () => {
    await expect(refreshSessionTokens()).rejects.toMatchObject({
      message: "Not authenticated",
      statusCode: 401,
    });
  });
});
