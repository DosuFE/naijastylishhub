"use client";

import Link from "next/link";

import { useAuth } from "@/features/auth/hooks/use-auth-context";
import { useProfile } from "@/features/auth/hooks/use-auth";
import { resolveHeaderAuthPresentation } from "@/features/auth/lib/profile-display";

export function TopBarAuth() {
  const { isAuthenticated } = useAuth();
  const profileQuery = useProfile();

  if (!isAuthenticated) {
    return (
      <p className="hidden text-muted-foreground sm:block">
        Hi!{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>{" "}
        or{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          register
        </Link>
      </p>
    );
  }

  const presentation = resolveHeaderAuthPresentation({
    isAuthenticated,
    profile: profileQuery.data,
    isProfileLoading: profileQuery.isLoading,
    isProfileError: profileQuery.isError,
  });

  if (presentation.kind === "authenticated-loading") {
    return (
      <p className="hidden items-center gap-2 sm:flex">
        <span className="h-3 w-16 animate-pulse rounded bg-muted" aria-hidden />
        <span className="sr-only">Loading account</span>
      </p>
    );
  }

  if (presentation.kind === "authenticated-profile") {
    return (
      <p className="hidden max-w-[12rem] truncate text-muted-foreground sm:block">
        Hi,{" "}
        <span className="font-semibold text-foreground">
          {presentation.displayName}
        </span>
      </p>
    );
  }

  return (
    <p className="hidden text-muted-foreground sm:block">
      Hi, <span className="font-semibold text-foreground">there</span>
    </p>
  );
}
