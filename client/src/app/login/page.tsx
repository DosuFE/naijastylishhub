import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { resolvePasswordResetSuccess } from "@/features/auth/lib/resolve-password-reset-success";
import { resolveRegistrationSuccess } from "@/features/auth/lib/resolve-registration-success";
import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Sign in",
  description: `Sign in to your ${siteConfig.name} account.`,
  alternates: { canonical: `${siteConfig.url}/login` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

type LoginPageProps = {
  searchParams: Promise<{
    callbackUrl?: string | string[];
    registered?: string | string[];
    reset?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const callbackUrl = resolveSafeCallbackUrl(params.callbackUrl);
  const showRegistrationSuccess = resolveRegistrationSuccess(params.registered);
  const showPasswordResetSuccess = resolvePasswordResetSuccess(params.reset);

  return (
    <AuthShell
      title="Sign in"
      description="Welcome back. Sign in to continue shopping on NaijaStyleHub."
    >
      <LoginForm
        callbackUrl={callbackUrl}
        showRegistrationSuccess={showRegistrationSuccess}
        showPasswordResetSuccess={showPasswordResetSuccess}
      />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          Register
        </Link>
      </p>
    </AuthShell>
  );
}
