const SENSITIVE_QUERY_PARAMS = ['token'] as const;

/**
 * Redacts sensitive query parameters before logging or returning request paths.
 */
export function sanitizeRequestUrl(url: string): string {
  const queryIndex = url.indexOf('?');

  if (queryIndex === -1) {
    return url;
  }

  const path = url.slice(0, queryIndex);
  const params = new URLSearchParams(url.slice(queryIndex + 1));
  let redacted = false;

  for (const param of SENSITIVE_QUERY_PARAMS) {
    if (params.has(param)) {
      params.set(param, '[REDACTED]');
      redacted = true;
    }
  }

  if (!redacted) {
    return url;
  }

  const query = params.toString();

  return query ? `${path}?${query}` : path;
}
