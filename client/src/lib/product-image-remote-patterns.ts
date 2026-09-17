/** Matches Next.js `images.remotePatterns` entries used in `next.config.ts`. */
export type ProductImageRemotePattern = {
  protocol: "http" | "https";
  hostname: string;
  port?: string;
  pathname?: string;
};

export const DEFAULT_API_URL = "http://localhost:5000/api/v1";
export const CLOUDINARY_IMAGE_HOST = "res.cloudinary.com";
export const LOCAL_UPLOADS_PATHNAME = "/uploads/**";

function patternKey(pattern: ProductImageRemotePattern): string {
  return [
    pattern.protocol,
    pattern.hostname,
    pattern.port ?? "",
    pattern.pathname ?? "",
  ].join("|");
}

function originToUploadsPattern(origin: string): ProductImageRemotePattern | null {
  try {
    const url = new URL(origin);

    return {
      protocol: url.protocol === "https:" ? "https" : "http",
      hostname: url.hostname,
      ...(url.port ? { port: url.port } : {}),
      pathname: LOCAL_UPLOADS_PATHNAME,
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the media-serving origin from the public API base URL.
 * Falls back to the local development default when the value is missing or invalid.
 */
export function resolveMediaOriginFromApiUrl(
  apiUrl?: string | null,
): string | null {
  const candidates = [apiUrl?.trim(), DEFAULT_API_URL].filter(
    (value): value is string => Boolean(value),
  );

  for (const candidate of candidates) {
    try {
      return new URL(candidate).origin;
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Builds allowlisted remote image patterns for catalog media served by the API
 * (`/uploads/**`) and future Cloudinary-hosted assets.
 */
export function buildProductImageRemotePatterns(
  apiUrl?: string | null,
): ProductImageRemotePattern[] {
  const patterns: ProductImageRemotePattern[] = [];
  const seen = new Set<string>();

  const addPattern = (pattern: ProductImageRemotePattern) => {
    const key = patternKey(pattern);

    if (seen.has(key)) {
      return;
    }

    seen.add(key);
    patterns.push(pattern);
  };

  const mediaOrigin = resolveMediaOriginFromApiUrl(apiUrl);
  const uploadsPattern =
    mediaOrigin === null ? null : originToUploadsPattern(mediaOrigin);

  if (uploadsPattern) {
    addPattern(uploadsPattern);
  }

  addPattern({
    protocol: "https",
    hostname: CLOUDINARY_IMAGE_HOST,
    pathname: "/**",
  });

  return patterns;
}
