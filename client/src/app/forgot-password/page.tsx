import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Forgot password",
  description: `Reset your ${siteConfig.name} account password.`,
  alternates: { canonical: `${siteConfig.url}/forgot-password` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      description="Enter the email address linked to your account and we'll send reset instructions if an account exists."
    >
      <ForgotPasswordForm />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remember your password?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
