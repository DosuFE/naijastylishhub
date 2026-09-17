import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";

const AUTH_ENTRY_PATHS = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
]);

export type ProtectedRouteSearchInput =
  | URLSearchParams
  | { toString(): string }
  | string
  | null
  | undefined;

function normalizeSearch(search: ProtectedRouteSearchInput): string {
  if (!search) {
    return "";
  }

  if (typeof search === "string") {
    return search.startsWith("?") ? search.slice(1) : search;
  }

  return search.toString();
}

/**
 * Builds the post-login return path from the current route location.
 */
export function buildIntendedCallbackPath(
  pathname: string,
  search?: ProtectedRouteSearchInput,
): string {
  const query = normalizeSearch(search);

  return query ? `${pathname}?${query}` : pathname;
}

/**
 * Returns a safe /login redirect for unauthenticated access to a protected route,
 * or null on auth entry routes to avoid redirect loops.
 */
export function buildProtectedRouteLoginRedirect(
  pathname: string,
  search?: ProtectedRouteSearchInput,
): string | null {
  if (AUTH_ENTRY_PATHS.has(pathname)) {
    return null;
  }

  const intendedPath = buildIntendedCallbackPath(pathname, search);
  const safeCallback = resolveSafeCallbackUrl(intendedPath);

  if (safeCallback === "/") {
    return "/login";
  }

  const params = new URLSearchParams({ callbackUrl: safeCallback });
  return `/login?${params.toString()}`;
}

/**
 * Client route guards render protected content only when a session is present
 * and auth bootstrap has finished.
 */
export function shouldRenderAuthRouteGuardContent(
  isAuthenticated: boolean,
  isInitializing = false,
): boolean {
  if (isInitializing) {
    return false;
  }

  return isAuthenticated;
}

export function shouldRedirectUnauthenticatedRoute(
  isAuthenticated: boolean,
  isInitializing: boolean,
): boolean {
  return !isInitializing && !isAuthenticated;
}
