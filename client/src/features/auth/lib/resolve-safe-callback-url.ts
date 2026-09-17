const DEFAULT_CALLBACK_URL = "/";

/**
 * Returns a same-origin relative path safe for post-login navigation.
 * Rejects protocol-relative and absolute URLs to prevent open redirects.
 */
export function resolveSafeCallbackUrl(
  value: string | string[] | undefined,
): string {
  const raw = Array.isArray(value) ? value[0] : value;

  if (!raw || typeof raw !== "string") {
    return DEFAULT_CALLBACK_URL;
  }

  const trimmed = raw.trim();

  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return DEFAULT_CALLBACK_URL;
  }

  if (trimmed.includes("://")) {
    return DEFAULT_CALLBACK_URL;
  }

  return trimmed;
}
