import { apiRequest } from "@/lib/api-client";
import { refreshSessionTokens } from "@/lib/refresh-session";
import { tokenStore } from "@/lib/token-store";
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "@/schemas/auth.schema";
import type {
  AuthSession,
  AuthUser,
  DeviceSession,
  UserProfile,
} from "@/types/auth";

export const authService = {
  async register(input: RegisterInput): Promise<AuthUser> {
    // Built field by field rather than spread: the API runs
    // `forbidNonWhitelisted`, so sending `confirmPassword` would be a 400.
    return apiRequest<AuthUser>({
      method: "POST",
      url: "/auth/register",
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        password: input.password,
        ...(input.phone ? { phone: input.phone } : {}),
      },
    });
  },

  async login(input: LoginInput): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>({
      method: "POST",
      url: "/auth/login",
      data: input,
    });

    tokenStore.setSession(session);

    return session;
  },

  async refreshSession(): Promise<AuthSession> {
    return refreshSessionTokens();
  },

  async logout(): Promise<void> {
    const refreshToken = tokenStore.getRefreshToken();

    try {
      if (refreshToken) {
        await apiRequest<null>({
          method: "POST",
          url: "/auth/logout",
          data: { refreshToken },
        });
      }
    } finally {
      // Clear locally even if the call fails, so the UI never appears signed
      // in with credentials the server has already rejected.
      tokenStore.clear();
    }
  },

  async logoutEverywhere(): Promise<{ revokedCount: number }> {
    const result = await apiRequest<{ revokedCount: number }>({
      method: "POST",
      url: "/auth/logout-all",
    });

    tokenStore.clear();

    return result;
  },

  getProfile(): Promise<UserProfile> {
    return apiRequest<UserProfile>({ method: "GET", url: "/users/me" });
  },

  listSessions(): Promise<DeviceSession[]> {
    return apiRequest<DeviceSession[]>({ method: "GET", url: "/auth/sessions" });
  },

  revokeSession(tokenId: string): Promise<null> {
    return apiRequest<null>({
      method: "DELETE",
      url: `/auth/sessions/${tokenId}`,
    });
  },

  verifyEmail(token: string): Promise<{ isEmailVerified: boolean }> {
    return apiRequest<{ isEmailVerified: boolean }>({
      method: "GET",
      url: "/auth/verify-email",
      params: { token },
    });
  },

  resendVerificationEmail(email: string): Promise<{ message: string }> {
    return apiRequest<{ message: string }>({
      method: "POST",
      url: "/auth/verify-email/resend",
      data: { email },
    });
  },

  forgotPassword(input: ForgotPasswordInput): Promise<null> {
    return apiRequest<null>({
      method: "POST",
      url: "/auth/forgot-password",
      data: { email: input.email },
    });
  },

  resetPassword(input: {
    token: string;
    newPassword: ResetPasswordInput["newPassword"];
  }): Promise<null> {
    return apiRequest<null>({
      method: "POST",
      url: "/auth/reset-password",
      data: {
        token: input.token,
        newPassword: input.newPassword,
      },
    });
  },
};
