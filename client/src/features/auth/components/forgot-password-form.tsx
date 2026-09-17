"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";

import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import {
  FORGOT_PASSWORD_SUCCESS_MESSAGE,
  forgotPasswordErrorMessage,
} from "@/features/auth/lib/auth-errors";
import { useForgotPassword } from "@/features/auth/hooks/use-auth";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/schemas/auth.schema";
import { cn } from "@/lib/utils";

export function ForgotPasswordForm() {
  const forgotPassword = useForgotPassword();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  async function onSubmit(values: ForgotPasswordInput) {
    try {
      await forgotPassword.mutateAsync(values);
    } catch {
      // Form-level error comes from mutation state; avoid unhandled rejections.
    }
  }

  if (forgotPassword.isSuccess) {
    return (
      <div className="space-y-4">
        <div
          className="rounded-lg border border-success/40 bg-success-soft px-3 py-3 text-sm text-foreground"
          role="status"
          aria-live="polite"
        >
          <p className="font-medium text-success">Check your email</p>
          <p className="mt-1 text-muted-foreground">
            {FORGOT_PASSWORD_SUCCESS_MESSAGE}
          </p>
        </div>

        <Link href="/login" className={cn(buttonVariants({ variant: "primary", fullWidth: true }))}>
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => {
        void handleSubmit(onSubmit)(event);
      }}
    >
      <div>
        <Label htmlFor="forgot-password-email">Email</Label>
        <Input
          id="forgot-password-email"
          type="email"
          autoComplete="email"
          className="mt-2"
          hasError={Boolean(errors.email)}
          disabled={forgotPassword.isPending}
          {...register("email")}
        />
        {errors.email && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      {forgotPassword.isError && (
        <p className="text-sm text-destructive" role="alert">
          {forgotPasswordErrorMessage(forgotPassword.error)}
        </p>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={forgotPassword.isPending}
      >
        {forgotPassword.isPending ? "Sending instructions..." : "Send reset instructions"}
      </Button>
    </form>
  );
}
