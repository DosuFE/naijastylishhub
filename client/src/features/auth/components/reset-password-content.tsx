"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";

import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { resetPasswordErrorMessage } from "@/features/auth/lib/auth-errors";
import { useResetPassword } from "@/features/auth/hooks/use-auth";
import { parseResetPasswordToken } from "@/features/auth/lib/parse-reset-password-token";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/schemas/auth.schema";
import { cn } from "@/lib/utils";

export function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = parseResetPasswordToken(searchParams.get("token"));
  const resetPassword = useResetPassword();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  if (!token) {
    return (
      <ResetPasswordState
        title="Invalid reset link"
        description="This password reset link is missing or incomplete. Request a new link to continue."
        actions={
          <div className="flex flex-col gap-3">
            <Link
              href="/forgot-password"
              className={buttonVariants({ variant: "primary", fullWidth: true })}
            >
              Request a new link
            </Link>
            <Link href="/login" className={buttonVariants({ variant: "outline", fullWidth: true })}>
              Back to sign in
            </Link>
          </div>
        }
        variant="error"
      />
    );
  }

  async function onSubmit(values: ResetPasswordInput) {
    const currentToken = parseResetPasswordToken(searchParams.get("token"));

    if (!currentToken) {
      return;
    }

    try {
      await resetPassword.mutateAsync({
        token: currentToken,
        newPassword: values.newPassword,
      });
      router.push("/login?reset=1");
    } catch {
      // Form-level error comes from mutation state; avoid unhandled rejections.
    }
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event);
      }}
    >
      <p className="text-sm text-muted-foreground">
        Choose a new password with at least 8 characters, including an uppercase
        letter, a lowercase letter, and a number.
      </p>

      <div>
        <Label htmlFor="reset-new-password">New password</Label>
        <Input
          id="reset-new-password"
          type="password"
          autoComplete="new-password"
          className="mt-2"
          hasError={Boolean(errors.newPassword)}
          disabled={resetPassword.isPending}
          {...register("newPassword")}
        />
        {errors.newPassword && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.newPassword.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="reset-confirm-password">Confirm new password</Label>
        <Input
          id="reset-confirm-password"
          type="password"
          autoComplete="new-password"
          className="mt-2"
          hasError={Boolean(errors.confirmNewPassword)}
          disabled={resetPassword.isPending}
          {...register("confirmNewPassword")}
        />
        {errors.confirmNewPassword && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.confirmNewPassword.message}
          </p>
        )}
      </div>

      {resetPassword.isError && (
        <div className="space-y-2">
          <p className="text-sm text-destructive" role="alert">
            {resetPasswordErrorMessage(resetPassword.error)}
          </p>
          <Link
            href="/forgot-password"
            className="inline-block text-sm font-semibold text-primary hover:underline"
          >
            Request a new reset link
          </Link>
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={resetPassword.isPending}
      >
        {resetPassword.isPending ? "Updating password..." : "Reset password"}
      </Button>
    </form>
  );
}

function ResetPasswordState({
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
