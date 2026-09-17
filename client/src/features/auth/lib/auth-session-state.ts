/**
 * Pure helpers for client authentication presence.
 * Credentials remain in tokenStore; these functions are UI/query gating only.
 */

export function isAuthenticatedFromAccessToken(
  accessToken: string | null | undefined,
): boolean {
  return Boolean(accessToken);
}

export function shouldAttemptAuthRestoration(
  accessToken: string | null | undefined,
  hasPersistedRefreshToken: boolean,
): boolean {
  return !isAuthenticatedFromAccessToken(accessToken) && hasPersistedRefreshToken;
}

/** Clears auth query caches when the session transitions to signed-out. */
export function shouldClearAuthQueriesOnTransition(
  wasAuthenticated: boolean,
  isAuthenticated: boolean,
): boolean {
  return wasAuthenticated && !isAuthenticated;
}
