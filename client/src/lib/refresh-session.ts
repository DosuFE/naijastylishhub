import axios from "axios";

import { env } from "@/lib/env";
import { tokenStore } from "@/lib/token-store";
import type { ApiResponse } from "@/types/api";
import type { AuthSession } from "@/types/auth";

import { ApiError } from "./api-error";

/**
 * Single in-flight refresh promise shared by the API client and auth bootstrap.
 * Concurrent refresh attempts would rotate the token twice and revoke the session.
 */
let refreshInFlight: Promise<AuthSession> | null = null;

export async function refreshSessionTokens(): Promise<AuthSession> {
  tokenStore.hydrateRefreshTokenFromStorage();

  const currentRefreshToken = tokenStore.getRefreshToken();

  if (!currentRefreshToken) {
    throw new ApiError("Not authenticated", 401);
  }

  refreshInFlight ??= axios
    .post<ApiResponse<AuthSession>>(
      `${env.NEXT_PUBLIC_API_URL}/auth/refresh`,
      { refreshToken: currentRefreshToken },
      { withCredentials: true },
    )
    .then(({ data }) => {
      const session = data.data;

      tokenStore.setSession({
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      });

      return session;
    })
    .finally(() => {
      refreshInFlight = null;
    });

  return refreshInFlight;
}
