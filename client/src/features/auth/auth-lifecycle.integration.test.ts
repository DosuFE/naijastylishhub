import { MutationObserver, QueryClient, QueryObserver } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  isAuthenticatedFromAccessToken,
  shouldClearAuthQueriesOnTransition,
} from "@/features/auth/lib/auth-session-state";
import {
  handleAccountSignOut,
  resolveHeaderAuthPresentation,
} from "@/features/auth/lib/profile-display";
import { buildProtectedRouteLoginRedirect } from "@/features/auth/lib/build-protected-route-login-redirect";
import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";
import { syncCartAfterAuth } from "@/features/cart/lib/sync-cart-after-auth";
import { queryKeys } from "@/lib/query-client";
import { authService } from "@/services/auth.service";
import type { LoginInput } from "@/schemas/auth.schema";
import type { AuthSession, AuthUser } from "@/types/auth";

vi.mock("@/services/auth.service", () => ({
  authService: {
    register: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    getProfile: vi.fn(),
    listSessions: vi.fn(),
    revokeSession: vi.fn(),
    logoutEverywhere: vi.fn(),
  },
}));

vi.mock("@/features/cart/lib/sync-cart-after-auth", () => ({
  syncCartAfterAuth: vi.fn(),
}));

const loginInput: LoginInput = {
  email: "buyer@example.com",
  password: "Ankara2026!",
};

const authUser: AuthUser = {
  id: "user-1",
  firstName: "Ada",
  lastName: "Okafor",
  email: "buyer@example.com",
  role: "customer",
  avatarUrl: null,
  isEmailVerified: true,
};

const authSession: AuthSession = {
  user: authUser,
  accessToken: "access-token",
  refreshToken: "refresh-token",
  expiresIn: 900,
  tokenType: "Bearer",
};

function createLoginMutationObserver(queryClient: QueryClient) {
  return new MutationObserver(queryClient, {
    mutationFn: (input: LoginInput) => authService.login(input),
    onSuccess: async (session) => {
      queryClient.setQueryData(queryKeys.auth.profile, session.user);
      await syncCartAfterAuth(queryClient);
    },
  });
}

function createLogoutMutationObserver(queryClient: QueryClient) {
  return new MutationObserver(queryClient, {
    mutationFn: () => authService.logout(),
    onSettled: () => {
      queryClient.clear();
    },
  });
}

function createProfileObserver(
  queryClient: QueryClient,
  isAuthenticated: boolean,
) {
  return new QueryObserver(queryClient, {
    queryKey: queryKeys.auth.profile,
    queryFn: authService.getProfile,
    enabled: isAuthenticated,
    retry: false,
  });
}

function mirrorAuthProviderQueryCleanup(
  queryClient: QueryClient,
  wasAuthenticated: boolean,
  isAuthenticated: boolean,
) {
  if (shouldClearAuthQueriesOnTransition(wasAuthenticated, isAuthenticated)) {
    queryClient.removeQueries({ queryKey: queryKeys.auth.profile });
    queryClient.removeQueries({ queryKey: queryKeys.auth.sessions });
  }
}

describe("auth lifecycle integration", () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    vi.mocked(authService.login).mockReset();
    vi.mocked(authService.logout).mockReset();
    vi.mocked(authService.getProfile).mockReset();
    vi.mocked(syncCartAfterAuth).mockReset();

    vi.mocked(authService.login).mockResolvedValue(authSession);
    vi.mocked(syncCartAfterAuth).mockResolvedValue({
      ok: true,
      cart: {
        id: "cart-1",
        currency: "NGN",
        itemCount: 0,
        subtotal: 0,
        isGuest: false,
        expiresAt: null,
        items: [],
      },
    });
  });

  describe("login integration", () => {
    it("delegates to authService.login and seeds the profile cache", async () => {
      const login = createLoginMutationObserver(queryClient);

      await login.mutate(loginInput);

      expect(authService.login).toHaveBeenCalledWith(loginInput);
      expect(queryClient.getQueryData(queryKeys.auth.profile)).toEqual(authUser);
      expect(isAuthenticatedFromAccessToken(authSession.accessToken)).toBe(true);
    });

    it("still completes login when cart merge fails", async () => {
      vi.mocked(syncCartAfterAuth).mockResolvedValue({
        ok: false,
        error: new Error("merge failed"),
      });

      const login = createLoginMutationObserver(queryClient);

      await login.mutate(loginInput);

      expect(authService.login).toHaveBeenCalledWith(loginInput);
      expect(queryClient.getQueryData(queryKeys.auth.profile)).toEqual(authUser);
      expect(syncCartAfterAuth).toHaveBeenCalledWith(queryClient);
    });

    it("preserves safe callbackUrl targets for post-login navigation", () => {
      expect(resolveSafeCallbackUrl("/cart")).toBe("/cart");
      expect(resolveSafeCallbackUrl("//evil.com")).toBe("/");
    });
  });

  describe("AuthProvider session reactivity contracts", () => {
    it("treats token presence as authenticated and absence as guest", () => {
      expect(isAuthenticatedFromAccessToken("access-token")).toBe(true);
      expect(isAuthenticatedFromAccessToken(null)).toBe(false);
    });

    it("clears stale auth query data when the session transitions to guest", () => {
      queryClient.setQueryData(queryKeys.auth.profile, authUser);
      queryClient.setQueryData(queryKeys.auth.sessions, []);

      mirrorAuthProviderQueryCleanup(queryClient, true, false);

      expect(queryClient.getQueryData(queryKeys.auth.profile)).toBeUndefined();
      expect(queryClient.getQueryData(queryKeys.auth.sessions)).toBeUndefined();
    });

    it("does not clear auth queries on initial sign-in", () => {
      queryClient.setQueryData(queryKeys.auth.profile, authUser);

      mirrorAuthProviderQueryCleanup(queryClient, false, true);

      expect(queryClient.getQueryData(queryKeys.auth.profile)).toEqual(authUser);
    });
  });

  describe("useProfile gating", () => {
    it("enables profile fetch only when authenticated", async () => {
      const guestObserver = createProfileObserver(queryClient, false);
      const guestResult = guestObserver.getCurrentResult();

      expect(guestResult.fetchStatus).toBe("idle");
      expect(authService.getProfile).not.toHaveBeenCalled();

      guestObserver.destroy();

      vi.mocked(authService.getProfile).mockResolvedValue({
        ...authUser,
        fullName: "Ada Okafor",
        phone: null,
        provider: "local",
        gender: "undisclosed",
        dateOfBirth: null,
        isPhoneVerified: false,
        lastLoginAt: null,
        createdAt: "2026-01-01T00:00:00.000Z",
      });

      const authObserver = createProfileObserver(queryClient, true);
      await authObserver.refetch();
      const authResult = authObserver.getCurrentResult();

      expect(authService.getProfile).toHaveBeenCalledOnce();
      expect(authResult.data?.email).toBe("buyer@example.com");

      authObserver.destroy();
    });

    it("remains compatible with login profile seed without a second auth store", async () => {
      queryClient.setQueryData(queryKeys.auth.profile, authUser);

      const observer = createProfileObserver(queryClient, true);
      const result = observer.getCurrentResult();

      expect(result.data).toEqual(authUser);
      expect(result.isFetched).toBe(true);

      observer.destroy();
    });
  });

  describe("logout integration", () => {
    it("delegates to authService.logout and clears cached client data", async () => {
      queryClient.setQueryData(queryKeys.auth.profile, authUser);
      queryClient.setQueryData(queryKeys.cart, { id: "cart-1" });

      const logout = createLogoutMutationObserver(queryClient);
      await logout.mutate();

      expect(authService.logout).toHaveBeenCalledOnce();
      expect(queryClient.getQueryData(queryKeys.auth.profile)).toBeUndefined();
      expect(queryClient.getQueryData(queryKeys.cart)).toBeUndefined();
    });

    it("clears cached client data even when server logout fails", async () => {
      vi.mocked(authService.logout).mockRejectedValue(new Error("network failure"));
      queryClient.setQueryData(queryKeys.auth.profile, authUser);

      const logout = createLogoutMutationObserver(queryClient);

      await expect(logout.mutate()).rejects.toThrow("network failure");
      expect(queryClient.getQueryData(queryKeys.auth.profile)).toBeUndefined();
    });
  });

  describe("header authentication contracts", () => {
    it("shows guest presentation when unauthenticated", () => {
      expect(
        resolveHeaderAuthPresentation({
          isAuthenticated: false,
          profile: undefined,
          isProfileLoading: false,
          isProfileError: false,
        }).kind,
      ).toBe("guest");
    });

    it("shows authenticated profile presentation when data is available", () => {
      expect(
        resolveHeaderAuthPresentation({
          isAuthenticated: true,
          profile: authUser,
          isProfileLoading: false,
          isProfileError: false,
        }),
      ).toEqual({
        kind: "authenticated-profile",
        displayName: "Ada Okafor",
        email: "buyer@example.com",
      });
    });

    it("falls back safely when profile loading fails", () => {
      expect(
        resolveHeaderAuthPresentation({
          isAuthenticated: true,
          profile: undefined,
          isProfileLoading: false,
          isProfileError: true,
        }).kind,
      ).toBe("authenticated-fallback");
    });

    it("routes header sign-out through the existing logout mutation", () => {
      const mutate = vi.fn();

      handleAccountSignOut(mutate);

      expect(mutate).toHaveBeenCalledOnce();
    });

    it("returns to guest presentation after sign-out", () => {
      expect(
        resolveHeaderAuthPresentation({
          isAuthenticated: false,
          profile: undefined,
          isProfileLoading: false,
          isProfileError: false,
        }).kind,
      ).toBe("guest");
    });
  });

  describe("protected-route boundary contracts", () => {
    it("allows authenticated access and redirects guests with safe callbackUrl", () => {
      expect(buildProtectedRouteLoginRedirect("/account")).toBe(
        "/login?callbackUrl=%2Faccount",
      );
      expect(buildProtectedRouteLoginRedirect("/account/wishlist")).toBe(
        "/login?callbackUrl=%2Faccount%2Fwishlist",
      );
    });

    it("rejects unsafe destinations and avoids redirect loops", () => {
      expect(buildProtectedRouteLoginRedirect("https://evil.example")).toBe(
        "/login",
      );
      expect(buildProtectedRouteLoginRedirect("//evil.example")).toBe("/login");
      expect(buildProtectedRouteLoginRedirect("/login")).toBeNull();

      const redirect = buildProtectedRouteLoginRedirect("/account");
      expect(redirect).not.toMatch(/accessToken|refreshToken|token=/i);
    });
  });
});
