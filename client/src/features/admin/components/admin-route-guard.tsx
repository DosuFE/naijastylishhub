"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect } from "react";

import { buildAdminLoginRedirect } from "@/features/admin/lib/resolve-safe-admin-callback-url";
import { isStaffRole } from "@/features/admin/lib/staff-roles";
import { useProfile } from "@/features/auth/hooks/use-auth";
import { useAuth } from "@/features/auth/hooks/use-auth-context";

export function AdminRouteGuard({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminRouteGuardLoading />}>
      <AdminRouteGuardInner>{children}</AdminRouteGuardInner>
    </Suspense>
  );
}

function AdminRouteGuardLoading() {
  return (
    <div
      className="flex min-h-[40vh] items-center justify-center border-t border-border bg-muted/30 text-sm text-muted-foreground"
      role="status"
    >
      Loading admin…
    </div>
  );
}

function AdminRouteGuardInner({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isAuthenticated, isInitializing } = useAuth();
  const profile = useProfile();

  useEffect(() => {
    if (isInitializing) {
      return;
    }

    if (!isAuthenticated) {
      router.replace(buildAdminLoginRedirect(pathname, searchParams));
      return;
    }

    if (profile.isSuccess && !isStaffRole(profile.data.role)) {
      router.replace("/");
    }
  }, [
    isAuthenticated,
    isInitializing,
    pathname,
    profile.data?.role,
    profile.isSuccess,
    router,
    searchParams,
  ]);

  if (isInitializing) {
    return <AdminRouteGuardLoading />;
  }

  if (!isAuthenticated) {
    return <AdminRouteGuardLoading />;
  }

  if (profile.isLoading || !profile.data) {
    return <AdminRouteGuardLoading />;
  }

  if (!isStaffRole(profile.data.role)) {
    return null;
  }

  return <>{children}</>;
}
