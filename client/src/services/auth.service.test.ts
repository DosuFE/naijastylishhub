import { beforeEach, describe, expect, it, vi } from "vitest";

import { authService } from "@/services/auth.service";
import { tokenStore } from "@/lib/token-store";

const apiRequest = vi.fn();

vi.mock("@/lib/api-client", () => ({
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));

vi.mock("@/lib/token-store", () => ({
  tokenStore: {
    setSession: vi.fn(),
    clear: vi.fn(),
    getRefreshToken: vi.fn(() => "refresh-token"),
    getAccessToken: vi.fn(() => null),
  },
}));

const registerInput = {
  firstName: "Ada",
  lastName: "Okafor",
  email: "ada@example.com",
  phone: "",
  password: "Ankara2026!",
  confirmPassword: "Ankara2026!",
};

describe("authService.login", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    vi.mocked(tokenStore.setSession).mockClear();
    apiRequest.mockResolvedValue({
      user: { id: "user-1", email: "buyer@example.com" },
      accessToken: "access-token",
      refreshToken: "refresh-token",
      expiresIn: 900,
      tokenType: "Bearer",
    });
  });

  it("posts credentials to the login endpoint", async () => {
    await authService.login({
      email: "buyer@example.com",
      password: "Ankara2026!",
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/auth/login",
      data: {
        email: "buyer@example.com",
        password: "Ankara2026!",
      },
    });
  });

  it("stores the returned token pair in tokenStore", async () => {
    const session = {
      user: { id: "user-1", email: "buyer@example.com" },
      accessToken: "access-token",
      refreshToken: "refresh-token",
      expiresIn: 900,
      tokenType: "Bearer" as const,
    };

    apiRequest.mockResolvedValue(session);

    await authService.login({
      email: "buyer@example.com",
      password: "Ankara2026!",
    });

    expect(tokenStore.setSession).toHaveBeenCalledWith(session);
  });
});

describe("authService.register", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    vi.mocked(tokenStore.setSession).mockClear();
    apiRequest.mockResolvedValue({
      id: "user-1",
      email: "ada@example.com",
      firstName: "Ada",
      lastName: "Okafor",
    });
  });

  it("posts whitelisted registration fields only", async () => {
    await authService.register(registerInput);

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/auth/register",
      data: {
        firstName: "Ada",
        lastName: "Okafor",
        email: "ada@example.com",
        password: "Ankara2026!",
      },
    });
  });

  it("includes phone when provided", async () => {
    await authService.register({
      ...registerInput,
      phone: "08012345678",
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/auth/register",
      data: {
        firstName: "Ada",
        lastName: "Okafor",
        email: "ada@example.com",
        password: "Ankara2026!",
        phone: "08012345678",
      },
    });
  });

  it("does not establish a client session", async () => {
    await authService.register(registerInput);

    expect(tokenStore.setSession).not.toHaveBeenCalled();
  });
});

describe("authService.logout", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    vi.mocked(tokenStore.clear).mockClear();
    vi.mocked(tokenStore.getRefreshToken).mockReturnValue("refresh-token");
  });

  it("revokes the refresh token on the server and clears local credentials", async () => {
    apiRequest.mockResolvedValue(null);

    await authService.logout();

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/auth/logout",
      data: { refreshToken: "refresh-token" },
    });
    expect(tokenStore.clear).toHaveBeenCalledOnce();
  });

  it("still clears local credentials when server logout fails", async () => {
    apiRequest.mockRejectedValue(new Error("network failure"));

    await expect(authService.logout()).rejects.toThrow("network failure");
    expect(tokenStore.clear).toHaveBeenCalledOnce();
  });
});

describe("authService.verifyEmail", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    vi.mocked(tokenStore.setSession).mockClear();
    vi.mocked(tokenStore.clear).mockClear();
  });

  it("calls the verify-email endpoint with the token as a query param", async () => {
    apiRequest.mockResolvedValue({ isEmailVerified: true });

    await authService.verifyEmail("verify-token");

    expect(apiRequest).toHaveBeenCalledWith({
      method: "GET",
      url: "/auth/verify-email",
      params: { token: "verify-token" },
    });
  });

  it("does not persist tokens in tokenStore", async () => {
    apiRequest.mockResolvedValue({ isEmailVerified: true });

    await authService.verifyEmail("verify-token");

    expect(tokenStore.setSession).not.toHaveBeenCalled();
    expect(tokenStore.clear).not.toHaveBeenCalled();
  });
});

describe("authService.forgotPassword", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    vi.mocked(tokenStore.setSession).mockClear();
  });

  it("posts the email to the forgot-password endpoint", async () => {
    apiRequest.mockResolvedValue(null);

    await authService.forgotPassword({ email: "buyer@example.com" });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/auth/forgot-password",
      data: { email: "buyer@example.com" },
    });
  });

  it("does not establish a client session", async () => {
    apiRequest.mockResolvedValue(null);

    await authService.forgotPassword({ email: "buyer@example.com" });

    expect(tokenStore.setSession).not.toHaveBeenCalled();
  });
});

describe("authService.resetPassword", () => {
  beforeEach(() => {
    apiRequest.mockReset();
    vi.mocked(tokenStore.setSession).mockClear();
    vi.mocked(tokenStore.clear).mockClear();
  });

  it("posts the token and new password to the reset-password endpoint", async () => {
    apiRequest.mockResolvedValue(null);

    await authService.resetPassword({
      token: "a".repeat(32),
      newPassword: "Ankara2026!",
    });

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/auth/reset-password",
      data: {
        token: "a".repeat(32),
        newPassword: "Ankara2026!",
      },
    });
  });

  it("does not persist tokens in tokenStore", async () => {
    apiRequest.mockResolvedValue(null);

    await authService.resetPassword({
      token: "a".repeat(32),
      newPassword: "Ankara2026!",
    });

    expect(tokenStore.setSession).not.toHaveBeenCalled();
    expect(tokenStore.clear).not.toHaveBeenCalled();
  });
});

describe("authService.resendVerificationEmail", () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  it("posts the email to the resend endpoint", async () => {
    apiRequest.mockResolvedValue({
      message: "If an account exists, a verification email has been sent.",
    });

    const result = await authService.resendVerificationEmail("buyer@example.com");

    expect(apiRequest).toHaveBeenCalledWith({
      method: "POST",
      url: "/auth/verify-email/resend",
      data: { email: "buyer@example.com" },
    });
    expect(result.message).toContain("verification email");
  });
});
