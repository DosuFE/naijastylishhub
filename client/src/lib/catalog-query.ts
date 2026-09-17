/**
 * Drops empty values and sorts keys so TanStack Query keys stay stable across
 * renders even when callers pass fresh object literals.
 */
export function stableCatalogParams<T extends object>(
  params: T,
): Partial<T> {
  const entries = Object.entries(params as Record<string, unknown>).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );

  entries.sort(([left], [right]) => left.localeCompare(right));

  return Object.fromEntries(entries) as Partial<T>;
}

export function encodeCatalogSlug(slug: string): string {
  return encodeURIComponent(slug.trim());
}

export function buildCatalogSearchParams(
  params: object = {},
): URLSearchParams {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(stableCatalogParams(params))) {
    if (typeof value === "boolean") {
      searchParams.set(key, value ? "true" : "false");
      continue;
    }

    searchParams.set(key, String(value));
  }

  return searchParams;
}

export function buildCatalogQueryString(params: object = {}): string {
  const searchParams = buildCatalogSearchParams(params);
  const query = searchParams.toString();

  return query ? `?${query}` : "";
}
