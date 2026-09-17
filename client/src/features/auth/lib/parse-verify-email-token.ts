/**
 * Reads the verification token from URL search params.
 * Returns null when missing or blank after trim.
 */
export function parseVerifyEmailToken(
  token: string | string[] | null | undefined,
): string | null {
  const raw = Array.isArray(token) ? token[0] : token;
  const trimmed = raw?.trim();

  return trimmed ? trimmed : null;
}
