import { ApiError } from "@/lib/api-client";

/** Exact message returned by the NestJS auth service for unverified local accounts. */
export const UNVERIFIED_EMAIL_LOGIN_SERVER_MESSAGE =
  "Please verify your email before signing in.";

export const UNVERIFIED_EMAIL_LOGIN_USER_MESSAGE =
  "Please verify your email before signing in. Check your inbox for the verification email.";

export function isUnverifiedEmailLoginError(error: unknown): boolean {
  if (!(error instanceof ApiError) || error.statusCode !== 401) {
    return false;
  }

  return (
    error.message === UNVERIFIED_EMAIL_LOGIN_SERVER_MESSAGE ||
    error.fieldErrors.includes(UNVERIFIED_EMAIL_LOGIN_SERVER_MESSAGE)
  );
}

export function loginErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (isUnverifiedEmailLoginError(error)) {
      return UNVERIFIED_EMAIL_LOGIN_USER_MESSAGE;
    }

    if (error.statusCode === 401) {
      return "Incorrect email or password. Please try again.";
    }

    if (error.statusCode === 429) {
      return "Too many sign-in attempts. Please wait a moment and try again.";
    }

    if (error.statusCode === 400 && error.fieldErrors.length > 0) {
      return error.fieldErrors[0] ?? error.message;
    }

    if (error.statusCode === 0) {
      return error.message;
    }

    return error.message;
  }

  return "We couldn't sign you in. Please try again.";
}

export const VERIFY_EMAIL_INVALID_MESSAGE =
  "Invalid or expired verification link.";

export function verifyEmailErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 400) {
      return VERIFY_EMAIL_INVALID_MESSAGE;
    }

    if (error.statusCode === 429) {
      return "Too many verification attempts. Please wait a moment and try again.";
    }

    if (error.statusCode === 0) {
      return error.message;
    }

    return "We couldn't verify your email. Please try again.";
  }

  return "We couldn't verify your email. Please try again.";
}

/** Matches FORGOT_PASSWORD_MESSAGE on the NestJS API. */
export const FORGOT_PASSWORD_SUCCESS_MESSAGE =
  "If an account exists with this email, a password reset link has been sent.";

/** Matches PASSWORD_RESET_INVALID_MESSAGE on the NestJS API. */
export const PASSWORD_RESET_INVALID_MESSAGE =
  "Invalid or expired password reset link.";

export const PASSWORD_RESET_USER_INVALID_MESSAGE =
  "That password reset link is invalid or has expired. Please request a new one.";

export function forgotPasswordErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 429) {
      return "Too many password reset requests. Please wait and try again later.";
    }

    if (error.statusCode === 400 && error.fieldErrors.length > 0) {
      return error.fieldErrors[0] ?? error.message;
    }

    if (error.statusCode === 0) {
      return error.message;
    }

    return "We couldn't process your request. Please try again.";
  }

  return "We couldn't process your request. Please try again.";
}

export function resetPasswordErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (
      error.statusCode === 400 &&
      (error.message === PASSWORD_RESET_INVALID_MESSAGE ||
        error.fieldErrors.includes(PASSWORD_RESET_INVALID_MESSAGE))
    ) {
      return PASSWORD_RESET_USER_INVALID_MESSAGE;
    }

    if (error.statusCode === 401) {
      return error.message;
    }

    if (error.statusCode === 429) {
      return "Too many reset attempts. Please wait a moment and try again.";
    }

    if (error.statusCode === 400 && error.fieldErrors.length > 0) {
      return error.fieldErrors[0] ?? error.message;
    }

    if (error.statusCode === 0) {
      return error.message;
    }

    return "We couldn't reset your password. Please try again.";
  }

  return "We couldn't reset your password. Please try again.";
}

export function registerErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 409) {
      return "An account with this email already exists. Sign in instead.";
    }

    if (error.statusCode === 429) {
      return "Too many registration attempts. Please wait a moment and try again.";
    }

    if (error.statusCode === 400 && error.fieldErrors.length > 0) {
      return error.fieldErrors[0] ?? error.message;
    }

    if (error.statusCode === 0) {
      return error.message;
    }

    return error.message;
  }

  return "We couldn't create your account. Please try again.";
}
