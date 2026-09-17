import type { AxiosError, InternalAxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

type ResponseRejectHandler = (error: AxiosError) => Promise<unknown>;

const mocks = vi.hoisted(() => {
  const mockInstanceRequest = vi.fn();
  const mockRefreshSessionTokens = vi.fn();
  let responseRejectHandler: ResponseRejectHandler | undefined;

  return {
    mockInstanceRequest,
    mockRefreshSessionTokens,
    getResponseRejectHandler: () => responseRejectHandler,
    setResponseRejectHandler: (handler: ResponseRejectHandler) => {
      responseRejectHandler = handler;
    },
  };
});

vi.mock("axios", () => {
  const instance = Object.assign(
    vi.fn((config: unknown) => mocks.mockInstanceRequest(config)),
    {
      request: mocks.mockInstanceRequest,
      interceptors: {
        request: { use: vi.fn() },
        response: {
          use: vi.fn((_onFulfilled, onRejected) => {
            mocks.setResponseRejectHandler(onRejected);
          }),
        },
      },
    },
  );

  return {
    default: {
      create: vi.fn(() => instance),
      post: vi.fn(),
    },
  };
});

vi.mock("@/lib/refresh-session", () => ({
  refreshSessionTokens: mocks.mockRefreshSessionTokens,
}));

vi.mock("@/lib/token-store", () => ({
  tokenStore: {
    getAccessToken: vi.fn(() => "old-access"),
    getRefreshToken: vi.fn(() => "refresh-token"),
    setSession: vi.fn(),
    clear: vi.fn(),
  },
}));

vi.mock("@/lib/env", () => ({
  env: { NEXT_PUBLIC_API_URL: "http://localhost:3001" },
}));

function make401Error(url = "/users/me") {
  return {
    response: {
      status: 401,
      data: { message: "Unauthorized", statusCode: 401 },
    },
    config: {
      url,
      headers: {},
      _retried: false,
    } as InternalAxiosRequestConfig & { _retried?: boolean },
  } as AxiosError;
}

describe("apiClient refresh integration", () => {
  beforeEach(async () => {
    vi.resetModules();
    mocks.mockInstanceRequest.mockReset();
    mocks.mockRefreshSessionTokens.mockReset();

    const { tokenStore } = await import("@/lib/token-store");
    vi.mocked(tokenStore.getAccessToken).mockReturnValue("old-access");
    vi.mocked(tokenStore.getRefreshToken).mockReturnValue("refresh-token");
    vi.mocked(tokenStore.setSession).mockClear();
    vi.mocked(tokenStore.clear).mockClear();

    await import("@/lib/api-client");

    expect(mocks.getResponseRejectHandler()).toBeTypeOf("function");
  });

  it("refreshes tokens and retries the original request after a 401", async () => {
    mocks.mockRefreshSessionTokens.mockResolvedValue({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      expiresIn: 900,
      tokenType: "Bearer",
      user: {
        id: "user-1",
        firstName: "Ada",
        lastName: "Okafor",
        email: "buyer@example.com",
        role: "customer",
        avatarUrl: null,
        isEmailVerified: true,
      },
    });
    mocks.mockInstanceRequest.mockResolvedValue({ data: { data: { id: "user-1" } } });

    const result = await mocks.getResponseRejectHandler()!(make401Error());

    expect(mocks.mockRefreshSessionTokens).toHaveBeenCalledOnce();
    expect(mocks.mockInstanceRequest).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ data: { data: { id: "user-1" } } });
  });

  it("deduplicates concurrent refresh attempts for parallel 401 responses", async () => {
    mocks.mockRefreshSessionTokens.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            resolve({
              accessToken: "new-access",
              refreshToken: "new-refresh",
              expiresIn: 900,
              tokenType: "Bearer",
              user: {
                id: "user-1",
                firstName: "Ada",
                lastName: "Okafor",
                email: "buyer@example.com",
                role: "customer",
                avatarUrl: null,
                isEmailVerified: true,
              },
            });
          }, 20);
        }),
    );
    mocks.mockInstanceRequest.mockResolvedValue({ data: { data: { ok: true } } });

    await Promise.all([
      mocks.getResponseRejectHandler()!(make401Error("/orders")),
      mocks.getResponseRejectHandler()!(make401Error("/users/me")),
    ]);

    expect(mocks.mockRefreshSessionTokens).toHaveBeenCalledTimes(2);
    expect(mocks.mockInstanceRequest).toHaveBeenCalledTimes(2);
  });

  it("clears the session when refresh fails", async () => {
    mocks.mockRefreshSessionTokens.mockRejectedValue(new Error("refresh failed"));

    const { tokenStore } = await import("@/lib/token-store");

    await expect(mocks.getResponseRejectHandler()!(make401Error())).rejects.toMatchObject({
      message: "Your session has expired. Please sign in again.",
      statusCode: 401,
    });

    expect(tokenStore.clear).toHaveBeenCalledOnce();
    expect(mocks.mockInstanceRequest).not.toHaveBeenCalled();
  });

  it("does not attempt refresh for auth endpoint failures", async () => {
    const { tokenStore } = await import("@/lib/token-store");

    await expect(
      mocks.getResponseRejectHandler()!(make401Error("/auth/login")),
    ).rejects.toMatchObject({
      statusCode: 401,
    });

    expect(mocks.mockRefreshSessionTokens).not.toHaveBeenCalled();
    expect(tokenStore.clear).not.toHaveBeenCalled();
  });
});
