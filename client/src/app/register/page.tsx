import type { Metadata } from "next";
import Link from "next/link";

import { AuthShell } from "@/features/auth/components/auth-shell";
import { RegisterForm } from "@/features/auth/components/register-form";
import {
  registrationShellCopy,
  resolveRegistrationContext,
} from "@/features/auth/lib/resolve-registration-context";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Create account",
  description: `Create your ${siteConfig.name} account.`,
  alternates: { canonical: `${siteConfig.url}/register` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

type RegisterPageProps = {
  searchParams: Promise<{
    intent?: string | string[];
    plan?: string | string[];
    callbackUrl?: string | string[];
  }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const context = resolveRegistrationContext(params);
  const copy = registrationShellCopy(context);

  return (
    <AuthShell title={copy.title} description={copy.description}>
      <RegisterForm context={context} callbackUrl={params.callbackUrl} />

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
