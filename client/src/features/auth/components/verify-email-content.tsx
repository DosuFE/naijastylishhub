"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { verifyEmailErrorMessage } from "@/features/auth/lib/auth-errors";
import { useVerifyEmail } from "@/features/auth/hooks/use-auth";
import { parseVerifyEmailToken } from "@/features/auth/lib/parse-verify-email-token";
import { cn } from "@/lib/utils";

export function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = parseVerifyEmailToken(searchParams.get("token"));
  const verification = useVerifyEmail(token);

  if (!token) {
    return (
      <VerificationState
        title="Invalid verification link"
        description="This link is missing or incomplete. Request a new verification email from the sign-in page."
        actions={
          <Link href="/login" className={buttonVariants({ fullWidth: true })}>
            Back to Login
          </Link>
        }
      />
    );
  }

  if (verification.isPending) {
    return (
      <VerificationState
        title="Verifying your email..."
        description="Please wait while we confirm your email address."
        actions={
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            This usually takes a moment.
          </p>
        }
      />
    );
  }

  if (verification.isSuccess) {
    return (
      <VerificationState
        title="Email verified successfully"
        description="You can now sign in to your account."
        actions={
          <Link href="/login" className={buttonVariants({ variant: "primary", fullWidth: true })}>
            Continue to Login
          </Link>
        }
        variant="success"
      />
    );
  }

  return (
    <VerificationState
      title="Verification failed"
      description={verifyEmailErrorMessage(verification.error)}
      actions={
        <div className="flex flex-col gap-3">
          <Button
            type="button"
            variant="primary"
            fullWidth
            disabled={verification.isFetching}
            onClick={() => {
              void verification.refetch();
            }}
          >
            {verification.isFetching ? "Verifying your email..." : "Try Again"}
          </Button>
          <Link href="/login" className={buttonVariants({ variant: "outline", fullWidth: true })}>
            Back to Login
          </Link>
        </div>
      }
      variant="error"
    />
  );
}

function VerificationState({
  title,
  description,
  actions,
  variant = "default",
}: {
  title: string;
  description: string;
  actions: ReactNode;
  variant?: "default" | "success" | "error";
}) {
  return (
    <div className="space-y-4 text-center sm:text-left">
      <div
        className={cn(
          "rounded-lg border px-3 py-3 text-sm",
          variant === "success" && "border-success/40 bg-success-soft text-foreground",
          variant === "error" && "border-destructive/30 bg-destructive/5 text-foreground",
          variant === "default" && "border-border bg-secondary/40 text-foreground",
        )}
        role="status"
        aria-live="polite"
      >
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-muted-foreground">{description}</p>
      </div>

      {actions}
    </div>
  );
}
