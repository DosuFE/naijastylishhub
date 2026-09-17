/** Minimum token length enforced by ResetPasswordDto on the API. */
const RESET_TOKEN_MIN_LENGTH = 20;

/** Maximum token length enforced by ResetPasswordDto on the API. */
const RESET_TOKEN_MAX_LENGTH = 128;

/**
 * Reads the password reset token from URL search params.
 * Returns null when missing, blank, or outside the server-accepted length range.
 */
export function parseResetPasswordToken(
  token: string | string[] | null | undefined,
): string | null {
  const raw = Array.isArray(token) ? token[0] : token;
  const trimmed = raw?.trim();

  if (
    !trimmed ||
    trimmed.length < RESET_TOKEN_MIN_LENGTH ||
    trimmed.length > RESET_TOKEN_MAX_LENGTH
  ) {
    return null;
  }

  return trimmed;
}
