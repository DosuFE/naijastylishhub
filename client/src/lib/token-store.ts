/**
 * Holds the access token in memory only.
 *
 * The access token is short lived (15 minutes) and never written to
 * localStorage, so an XSS payload cannot lift a long-lived credential. The
 * refresh token belongs in an HTTP-only cookie set by the API; until that
 * endpoint lands, the refresh token is mirrored in sessionStorage so a
 * full-page redirect (for example Paystack checkout) can recover the session
 * within the same browser tab.
 */

const REFRESH_TOKEN_STORAGE_KEY = "nsh_refresh_session";

let accessToken: string | null = null;
let refreshToken: string | null = null;

type Listener = (token: string | null) => void;

const listeners = new Set<Listener>();

function canUseSessionStorage(): boolean {
  return typeof globalThis.sessionStorage !== "undefined";
}

function persistRefreshToken(token: string | null) {
  if (!canUseSessionStorage()) {
    return;
  }

  if (token) {
    globalThis.sessionStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, token);
    return;
  }

  globalThis.sessionStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
}

function readPersistedRefreshToken(): string | null {
  if (!canUseSessionStorage()) {
    return null;
  }

  return globalThis.sessionStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
}

export const tokenStore = {
  getAccessToken: () => accessToken,
  getRefreshToken: () => refreshToken,

  hasPersistedRefreshToken(): boolean {
    return Boolean(refreshToken ?? readPersistedRefreshToken());
  },

  hydrateRefreshTokenFromStorage() {
    if (refreshToken) {
      return;
    }

    const persisted = readPersistedRefreshToken();

    if (persisted) {
      refreshToken = persisted;
    }
  },

  setSession(tokens: { accessToken: string; refreshToken: string }) {
    accessToken = tokens.accessToken;
    refreshToken = tokens.refreshToken;
    persistRefreshToken(tokens.refreshToken);
    listeners.forEach((listener) => listener(accessToken));
  },

  setAccessToken(token: string | null) {
    accessToken = token;
    listeners.forEach((listener) => listener(accessToken));
  },

  clear() {
    accessToken = null;
    refreshToken = null;
    persistRefreshToken(null);
    listeners.forEach((listener) => listener(null));
  },

  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
