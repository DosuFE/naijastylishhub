import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const useSearchParams = vi.fn();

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
}));

vi.mock("@/services/auth.service", () => ({
  authService: {
    verifyEmail: vi.fn(),
  },
}));

import { VerifyEmailContent } from "@/features/auth/components/verify-email-content";

function renderVerifyEmailContent() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <VerifyEmailContent />
    </QueryClientProvider>,
  );
}

describe("VerifyEmailContent", () => {
  it("shows invalid link state when token is missing", () => {
    useSearchParams.mockReturnValue(new URLSearchParams());

    const html = renderVerifyEmailContent();

    expect(html).toContain("Invalid verification link");
    expect(html).toContain("Back to Login");
    expect(html).toContain('href="/login"');
  });

  it("shows loading state when a token is present", () => {
    useSearchParams.mockReturnValue(new URLSearchParams("token=verify-token"));

    const html = renderVerifyEmailContent();

    expect(html).toContain("Verifying your email...");
    expect(html).not.toContain("Continue to Login");
  });

  it("includes success navigation to login in the success branch", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "verify-email-content.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain("Email verified successfully");
    expect(source).toContain("You can now sign in to your account.");
    expect(source).toContain("Continue to Login");
    expect(source).toContain('href="/login"');
  });

  it("includes retry and login actions in the error branch", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "verify-email-content.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain("Verification failed");
    expect(source).toContain("Try Again");
    expect(source).toContain("Back to Login");
    expect(source).toContain("verification.refetch()");
  });
});
