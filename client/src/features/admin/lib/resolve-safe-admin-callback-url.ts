import {
  buildIntendedCallbackPath,
  type ProtectedRouteSearchInput,
} from "@/features/auth/lib/build-protected-route-login-redirect";
import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";

const DEFAULT_ADMIN_CALLBACK = "/admin";

/**
 * Same-origin admin return path for post-login navigation.
 * Falls back to `/admin` when the intended path is unsafe or outside `/admin`.
 */
export function resolveSafeAdminCallbackUrl(
  pathname: string,
  search?: ProtectedRouteSearchInput,
): string {
  const intended = buildIntendedCallbackPath(pathname, search);
  const safe = resolveSafeCallbackUrl(intended);

  if (!safe.startsWith("/admin")) {
    return DEFAULT_ADMIN_CALLBACK;
  }

  return safe;
}

/** Login redirect preserving the originally requested admin route. */
export function buildAdminLoginRedirect(
  pathname: string,
  search?: ProtectedRouteSearchInput,
): string {
  const callbackUrl = resolveSafeAdminCallbackUrl(pathname, search);
  const params = new URLSearchParams({ callbackUrl });

  return `/login?${params.toString()}`;
}
