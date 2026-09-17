import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const useSearchParams = vi.fn();
const useResetPassword = vi.fn();
const routerPush = vi.fn();

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => useSearchParams(),
  useRouter: () => ({
    push: routerPush,
  }),
}));

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useResetPassword: () => useResetPassword(),
}));

import { ResetPasswordContent } from "@/features/auth/components/reset-password-content";

const validToken = "a".repeat(32);

function renderResetPasswordContent() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        retry: false,
      },
    },
  });

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <ResetPasswordContent />
    </QueryClientProvider>,
  );
}

describe("ResetPasswordContent", () => {
  it("shows missing token state with recovery links", () => {
    useSearchParams.mockReturnValue(new URLSearchParams());
    useResetPassword.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
      isError: false,
      error: null,
    });

    const html = renderResetPasswordContent();

    expect(html).toContain("Invalid reset link");
    expect(html).toContain('href="/forgot-password"');
    expect(html).toContain('href="/login"');
  });

  it("renders the reset form when a valid token is present", () => {
    useSearchParams.mockReturnValue(new URLSearchParams(`token=${validToken}`));
    useResetPassword.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
      isError: false,
      error: null,
    });

    const html = renderResetPasswordContent();

    expect(html).toContain("reset-new-password");
    expect(html).toContain("reset-confirm-password");
    expect(html).toContain("Reset password");
    expect(html).not.toContain(validToken);
  });

  it("shows loading state while submitting", () => {
    useSearchParams.mockReturnValue(new URLSearchParams(`token=${validToken}`));
    useResetPassword.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: true,
      isError: false,
      error: null,
    });

    const html = renderResetPasswordContent();

    expect(html).toContain("Updating password...");
    expect(html).toContain("disabled");
  });

  it("does not persist or log the reset token", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "reset-password-content.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain("parseResetPasswordToken");
    expect(source).toContain('router.push("/login?reset=1")');
    expect(source).not.toMatch(/console\.log|localStorage|sessionStorage|cookie/i);
    expect(source).not.toMatch(/tokenStore|setSession/i);
  });

  it("submits token and newPassword without auto-login", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "reset-password-content.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain("resetPassword.mutateAsync");
    expect(source).toContain("newPassword: values.newPassword");
    expect(source).not.toContain("useLogin");
    expect(source).not.toContain("tokenStore");
  });

  it("includes invalid token recovery guidance in the error branch", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "reset-password-content.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain("resetPasswordErrorMessage");
    expect(source).toContain('href="/forgot-password"');
  });
});
