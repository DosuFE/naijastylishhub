import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const useForgotPassword = vi.fn();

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

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useForgotPassword: () => useForgotPassword(),
}));

import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { FORGOT_PASSWORD_SUCCESS_MESSAGE } from "@/features/auth/lib/auth-errors";

function renderForgotPasswordForm() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: {
        retry: false,
      },
    },
  });

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <ForgotPasswordForm />
    </QueryClientProvider>,
  );
}

describe("ForgotPasswordForm", () => {
  it("renders the email form by default", () => {
    useForgotPassword.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
      isSuccess: false,
      isError: false,
      error: null,
    });

    const html = renderForgotPasswordForm();

    expect(html).toContain("forgot-password-email");
    expect(html).toContain("Send reset instructions");
    expect(html).not.toContain(FORGOT_PASSWORD_SUCCESS_MESSAGE);
  });

  it("shows the generic success message without revealing account existence", () => {
    useForgotPassword.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
      isSuccess: true,
      isError: false,
      error: null,
    });

    const html = renderForgotPasswordForm();

    expect(html).toContain(FORGOT_PASSWORD_SUCCESS_MESSAGE);
    expect(html).not.toMatch(/not found|does not exist|account status/i);
    expect(html).toContain('href="/login"');
  });

  it("shows loading state while submitting", () => {
    useForgotPassword.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: true,
      isSuccess: false,
      isError: false,
      error: null,
    });

    const html = renderForgotPasswordForm();

    expect(html).toContain("Sending instructions...");
    expect(html).toContain("disabled");
  });

  it("includes safe error handling without account enumeration", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "forgot-password-form.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain("forgotPasswordErrorMessage");
    expect(source).not.toMatch(/console\.log|localStorage|sessionStorage|cookie/i);
    expect(source).not.toMatch(/not found|does not exist/i);
  });
});
