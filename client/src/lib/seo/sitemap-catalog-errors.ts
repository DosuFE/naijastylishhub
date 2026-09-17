import { ApiError } from "@/lib/api-error";

/**
 * Errors that indicate the catalog API could not be reached during sitemap
 * generation. These are expected in CI/CD builds when the API is not running.
 *
 * Other failures (validation, unexpected payloads, 4xx misconfiguration) are
 * intentionally not swallowed so build-time bugs remain visible.
 */
export function isSitemapCatalogUnavailableError(error: unknown): boolean {
  if (!(error instanceof ApiError)) {
    return false;
  }

  return (
    error.statusCode === 0 ||
    error.statusCode === 502 ||
    error.statusCode === 503 ||
    error.statusCode === 504
  );
}

export function warnSitemapCatalogFallback(reason: string): void {
  if (process.env.NODE_ENV === "production") {
    return;
  }

  console.warn(`[sitemap] ${reason} Emitting static public routes only.`);
}
