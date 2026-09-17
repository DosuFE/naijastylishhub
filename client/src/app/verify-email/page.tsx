import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { VerifyEmailContent } from "@/features/auth/components/verify-email-content";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Verify email",
  description: `Verify your ${siteConfig.name} account email address.`,
  alternates: { canonical: `${siteConfig.url}/verify-email` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function VerifyEmailPage() {
  return (
    <AuthShell
      title="Verify your email"
      description="Confirm your email address to activate your NaijaStyleHub account."
    >
      <Suspense fallback={<VerifyEmailFallback />}>
        <VerifyEmailContent />
      </Suspense>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already verified?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

function VerifyEmailFallback() {
  return (
    <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
      Loading verification...
    </p>
  );
}
