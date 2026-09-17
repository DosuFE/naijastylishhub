import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api-client";
import {
  FORGOT_PASSWORD_SUCCESS_MESSAGE,
  PASSWORD_RESET_INVALID_MESSAGE,
  PASSWORD_RESET_USER_INVALID_MESSAGE,
  UNVERIFIED_EMAIL_LOGIN_SERVER_MESSAGE,
  UNVERIFIED_EMAIL_LOGIN_USER_MESSAGE,
  VERIFY_EMAIL_INVALID_MESSAGE,
  forgotPasswordErrorMessage,
  isUnverifiedEmailLoginError,
  loginErrorMessage,
  resetPasswordErrorMessage,
  verifyEmailErrorMessage,
} from "@/features/auth/lib/auth-errors";
import { resolvePasswordResetSuccess } from "@/features/auth/lib/resolve-password-reset-success";
import { resolveRegistrationSuccess } from "@/features/auth/lib/resolve-registration-success";
import { resolveSafeCallbackUrl } from "@/features/auth/lib/resolve-safe-callback-url";

describe("loginErrorMessage", () => {
  it("maps the exact unverified-email server message to verification guidance", () => {
    const error = new ApiError(UNVERIFIED_EMAIL_LOGIN_SERVER_MESSAGE, 401);

    expect(isUnverifiedEmailLoginError(error)).toBe(true);
    expect(loginErrorMessage(error)).toBe(UNVERIFIED_EMAIL_LOGIN_USER_MESSAGE);
  });

  it("detects unverified-email errors from fieldErrors", () => {
    const error = new ApiError("Unauthorized", 401, [
      UNVERIFIED_EMAIL_LOGIN_SERVER_MESSAGE,
    ]);

    expect(isUnverifiedEmailLoginError(error)).toBe(true);
    expect(loginErrorMessage(error)).toBe(UNVERIFIED_EMAIL_LOGIN_USER_MESSAGE);
  });

  it("keeps generic invalid-credentials messaging for other 401 responses", () => {
    const error = new ApiError("Invalid email or password", 401);

    expect(isUnverifiedEmailLoginError(error)).toBe(false);
    expect(loginErrorMessage(error)).toBe(
      "Incorrect email or password. Please try again.",
    );
  });

  it("preserves existing fallback behavior for unrelated API errors", () => {
    expect(loginErrorMessage(new ApiError("Server unavailable", 503))).toBe(
      "Server unavailable",
    );
    expect(loginErrorMessage(new ApiError("Too many requests", 429))).toBe(
      "Too many sign-in attempts. Please wait a moment and try again.",
    );
    expect(loginErrorMessage(new Error("boom"))).toBe(
      "We couldn't sign you in. Please try again.",
    );
  });
});

describe("verifyEmailErrorMessage", () => {
  it("maps invalid token responses to a friendly message", () => {
    const error = new ApiError(VERIFY_EMAIL_INVALID_MESSAGE, 400);

    expect(verifyEmailErrorMessage(error)).toBe(VERIFY_EMAIL_INVALID_MESSAGE);
  });

  it("maps rate limiting to a friendly message", () => {
    expect(verifyEmailErrorMessage(new ApiError("Too many requests", 429))).toBe(
      "Too many verification attempts. Please wait a moment and try again.",
    );
  });

  it("does not expose raw server errors for other failures", () => {
    expect(
      verifyEmailErrorMessage(new ApiError("Redis connection refused", 500)),
    ).toBe("We couldn't verify your email. Please try again.");
    expect(verifyEmailErrorMessage(new Error("boom"))).toBe(
      "We couldn't verify your email. Please try again.",
    );
  });
});

describe("forgotPasswordErrorMessage", () => {
  it("maps rate limiting to a friendly message", () => {
    expect(forgotPasswordErrorMessage(new ApiError("Too many requests", 429))).toBe(
      "Too many password reset requests. Please wait and try again later.",
    );
  });

  it("does not expose account existence for server failures", () => {
    expect(
      forgotPasswordErrorMessage(new ApiError("User not found", 404)),
    ).toBe("We couldn't process your request. Please try again.");
    expect(forgotPasswordErrorMessage(new Error("boom"))).toBe(
      "We couldn't process your request. Please try again.",
    );
  });

  it("uses the generic success message constant aligned with the API", () => {
    expect(FORGOT_PASSWORD_SUCCESS_MESSAGE).toContain("If an account exists");
    expect(FORGOT_PASSWORD_SUCCESS_MESSAGE).not.toMatch(/not found|does not exist/i);
  });
});

describe("resetPasswordErrorMessage", () => {
  it("maps invalid or expired token responses to a user-friendly message", () => {
    const error = new ApiError(PASSWORD_RESET_INVALID_MESSAGE, 400);

    expect(resetPasswordErrorMessage(error)).toBe(PASSWORD_RESET_USER_INVALID_MESSAGE);
    expect(resetPasswordErrorMessage(error)).not.toContain("token");
  });

  it("maps rate limiting to a friendly message", () => {
    expect(resetPasswordErrorMessage(new ApiError("Too many requests", 429))).toBe(
      "Too many reset attempts. Please wait a moment and try again.",
    );
  });

  it("does not expose raw server errors for other failures", () => {
    expect(
      resetPasswordErrorMessage(new ApiError("Redis connection refused", 500)),
    ).toBe("We couldn't reset your password. Please try again.");
    expect(resetPasswordErrorMessage(new Error("boom"))).toBe(
      "We couldn't reset your password. Please try again.",
    );
  });
});

describe("login continuity helpers", () => {
  it("keeps registered=1 success detection unchanged", () => {
    expect(resolveRegistrationSuccess("1")).toBe(true);
    expect(resolveRegistrationSuccess("0")).toBe(false);
  });

  it("detects reset=1 success on the login page", () => {
    expect(resolvePasswordResetSuccess("1")).toBe(true);
    expect(resolvePasswordResetSuccess("0")).toBe(false);
  });

  it("keeps callbackUrl safety unchanged", () => {
    expect(resolveSafeCallbackUrl("/cart")).toBe("/cart");
    expect(resolveSafeCallbackUrl("//evil.com")).toBe("/");
  });
});
