"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import {
  isUnverifiedEmailLoginError,
  loginErrorMessage,
} from "@/features/auth/lib/auth-errors";
import { useLogin } from "@/features/auth/hooks/use-auth";
import { authService } from "@/services/auth.service";
import { loginSchema, type LoginInput } from "@/schemas/auth.schema";

export function LoginForm({
  callbackUrl = "/",
  showRegistrationSuccess = false,
  showPasswordResetSuccess = false,
}: {
  callbackUrl?: string;
  showRegistrationSuccess?: boolean;
  showPasswordResetSuccess?: boolean;
}) {
  const router = useRouter();
  const login = useLogin();
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  async function onSubmit(values: LoginInput) {
    setResendMessage(null);

    try {
      await login.mutateAsync(values);
      router.push(callbackUrl);
    } catch {
      // Form-level error comes from mutation state; avoid unhandled rejections.
    }
  }

  async function handleResendVerification() {
    const email = getValues("email").trim();

    if (!email) {
      setResendMessage("Enter your email address above, then try again.");
      return;
    }

    setIsResending(true);
    setResendMessage(null);

    try {
      const result = await authService.resendVerificationEmail(email);
      setResendMessage(result.message);
    } catch {
      setResendMessage(
        "We couldn't send a verification email right now. Please try again shortly.",
      );
    } finally {
      setIsResending(false);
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
      {showRegistrationSuccess && (
        <div
          className="rounded-lg border border-success/40 bg-success-soft px-3 py-3 text-sm text-foreground"
          role="status"
          aria-live="polite"
        >
          <p className="font-medium text-success">Account created successfully.</p>
          <p className="mt-1 text-muted-foreground">
            Check your email for a verification link, then sign in to continue.
          </p>
        </div>
      )}

      {showPasswordResetSuccess && (
        <div
          className="rounded-lg border border-success/40 bg-success-soft px-3 py-3 text-sm text-foreground"
          role="status"
          aria-live="polite"
        >
          <p className="font-medium text-success">Password reset successfully.</p>
          <p className="mt-1 text-muted-foreground">
            Sign in with your new password to continue.
          </p>
        </div>
      )}

      <div>
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          className="mt-2"
          hasError={Boolean(errors.email)}
          disabled={login.isPending}
          {...register("email")}
        />
        {errors.email && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="login-password">Password</Label>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          className="mt-2"
          hasError={Boolean(errors.password)}
          disabled={login.isPending}
          {...register("password")}
        />
        {errors.password && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.password.message}
          </p>
        )}
        <p className="mt-2 text-right text-sm">
          <Link href="/forgot-password" className="font-semibold text-primary hover:underline">
            Forgot password?
          </Link>
        </p>
      </div>

      {login.isError && (
        <div className="space-y-2">
          <p className="text-sm text-destructive" role="alert">
            {loginErrorMessage(login.error)}
          </p>

          {isUnverifiedEmailLoginError(login.error) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              fullWidth
              disabled={isResending || login.isPending}
              onClick={() => {
                void handleResendVerification();
              }}
            >
              {isResending ? "Sending verification email..." : "Resend verification email"}
            </Button>
          )}

          {resendMessage && (
            <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
              {resendMessage}
            </p>
          )}
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={login.isPending}
      >
        {login.isPending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
