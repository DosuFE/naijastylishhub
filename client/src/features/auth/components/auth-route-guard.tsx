"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";

import { useAuth } from "@/features/auth/hooks/use-auth-context";
import {
  buildProtectedRouteLoginRedirect,
  shouldRedirectUnauthenticatedRoute,
  shouldRenderAuthRouteGuardContent,
} from "@/features/auth/lib/build-protected-route-login-redirect";

/**
 * UX-only client boundary for authenticated routes. Server/API authorization
 * remains the real security layer.
 */
export function AuthRouteGuard({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AuthRouteGuardInner>{children}</AuthRouteGuardInner>
    </Suspense>
  );
}

function AuthRouteGuardInner({ children }: { children: ReactNode }) {
  const { isAuthenticated, isInitializing } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const redirectTo = buildProtectedRouteLoginRedirect(pathname, searchParams);

  useEffect(() => {
    if (!shouldRedirectUnauthenticatedRoute(isAuthenticated, isInitializing) || !redirectTo) {
      return;
    }

    router.replace(redirectTo);
  }, [isAuthenticated, isInitializing, redirectTo, router]);

  if (isInitializing) {
    return null;
  }

  if (!shouldRenderAuthRouteGuardContent(isAuthenticated, isInitializing)) {
    return null;
  }

  return children;
}
