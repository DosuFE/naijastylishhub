"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { buildPostRegistrationLoginUrl } from "@/features/auth/lib/build-post-registration-login-url";
import { registerErrorMessage } from "@/features/auth/lib/auth-errors";
import type { RegistrationContext } from "@/features/auth/lib/resolve-registration-context";
import { useRegister } from "@/features/auth/hooks/use-auth";
import { registerSchema, type RegisterInput } from "@/schemas/auth.schema";

export function RegisterForm({
  context,
  callbackUrl,
}: {
  context: RegistrationContext;
  callbackUrl?: string | string[];
}) {
  const router = useRouter();
  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: RegisterInput) {
    try {
      await registerMutation.mutateAsync(values);
      router.push(buildPostRegistrationLoginUrl({ context, callbackUrl }));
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
      {context.intent === "sell" && context.planName && (
        <p className="rounded-lg border border-border bg-secondary/40 px-3 py-2 text-sm text-muted-foreground">
          Selected plan: <span className="font-medium text-foreground">{context.planName}</span>
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="register-first-name">First name</Label>
          <Input
            id="register-first-name"
            autoComplete="given-name"
            className="mt-2"
            hasError={Boolean(errors.firstName)}
            disabled={registerMutation.isPending}
            {...register("firstName")}
          />
          {errors.firstName && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.firstName.message}
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="register-last-name">Last name</Label>
          <Input
            id="register-last-name"
            autoComplete="family-name"
            className="mt-2"
            hasError={Boolean(errors.lastName)}
            disabled={registerMutation.isPending}
            {...register("lastName")}
          />
          {errors.lastName && (
            <p className="mt-1.5 text-sm text-destructive" role="alert">
              {errors.lastName.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="register-email">Email</Label>
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          className="mt-2"
          hasError={Boolean(errors.email)}
          disabled={registerMutation.isPending}
          {...register("email")}
        />
        {errors.email && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="register-phone">Phone (optional)</Label>
        <Input
          id="register-phone"
          type="tel"
          autoComplete="tel"
          placeholder="08012345678"
          className="mt-2"
          hasError={Boolean(errors.phone)}
          disabled={registerMutation.isPending}
          {...register("phone")}
        />
        {errors.phone && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.phone.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="register-password">Password</Label>
        <Input
          id="register-password"
          type="password"
          autoComplete="new-password"
          className="mt-2"
          hasError={Boolean(errors.password)}
          disabled={registerMutation.isPending}
          {...register("password")}
        />
        {errors.password && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.password.message}
          </p>
        )}
      </div>

      <div>
        <Label htmlFor="register-confirm-password">Confirm password</Label>
        <Input
          id="register-confirm-password"
          type="password"
          autoComplete="new-password"
          className="mt-2"
          hasError={Boolean(errors.confirmPassword)}
          disabled={registerMutation.isPending}
          {...register("confirmPassword")}
        />
        {errors.confirmPassword && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      {registerMutation.isError && (
        <p className="text-sm text-destructive" role="alert">
          {registerErrorMessage(registerMutation.error)}
        </p>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={registerMutation.isPending}
      >
        {registerMutation.isPending ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
