import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { ResetPasswordContent } from "@/features/auth/components/reset-password-content";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Reset password",
  description: `Choose a new password for your ${siteConfig.name} account.`,
  alternates: { canonical: `${siteConfig.url}/reset-password` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      description="Choose a new password for your NaijaStyleHub account."
    >
      <Suspense fallback={<ResetPasswordFallback />}>
        <ResetPasswordContent />
      </Suspense>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remember your password?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

function ResetPasswordFallback() {
  return (
    <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
      Loading reset form...
    </p>
  );
}
