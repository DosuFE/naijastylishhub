import { describe, expect, it } from "vitest";

import {
  buildProductImageRemotePatterns,
  CLOUDINARY_IMAGE_HOST,
  DEFAULT_API_URL,
  LOCAL_UPLOADS_PATHNAME,
  resolveMediaOriginFromApiUrl,
} from "@/lib/product-image-remote-patterns";

describe("resolveMediaOriginFromApiUrl", () => {
  it("derives the API origin from a valid local API URL", () => {
    expect(resolveMediaOriginFromApiUrl("http://localhost:5000/api/v1")).toBe(
      "http://localhost:5000",
    );
  });

  it("falls back to the default local API origin when the value is missing", () => {
    expect(resolveMediaOriginFromApiUrl(undefined)).toBe("http://localhost:5000");
    expect(resolveMediaOriginFromApiUrl(null)).toBe("http://localhost:5000");
    expect(resolveMediaOriginFromApiUrl("   ")).toBe("http://localhost:5000");
  });

  it("falls back safely when the API URL is malformed", () => {
    expect(resolveMediaOriginFromApiUrl("not-a-url")).toBe("http://localhost:5000");
  });
});

describe("buildProductImageRemotePatterns", () => {
  it("includes the local uploads pathname for the API origin", () => {
    const patterns = buildProductImageRemotePatterns(
      "http://localhost:5000/api/v1",
    );

    expect(patterns).toContainEqual({
      protocol: "http",
      hostname: "localhost",
      port: "5000",
      pathname: LOCAL_UPLOADS_PATHNAME,
    });
  });

  it("includes the Cloudinary hostname for forward compatibility", () => {
    const patterns = buildProductImageRemotePatterns(DEFAULT_API_URL);

    expect(patterns).toContainEqual({
      protocol: "https",
      hostname: CLOUDINARY_IMAGE_HOST,
      pathname: "/**",
    });
  });

  it("does not duplicate patterns when called with the default API URL", () => {
    const patterns = buildProductImageRemotePatterns(DEFAULT_API_URL);
    const keys = patterns.map(
      (pattern) =>
        `${pattern.protocol}|${pattern.hostname}|${pattern.port ?? ""}|${pattern.pathname ?? ""}`,
    );

    expect(new Set(keys).size).toBe(keys.length);
    expect(patterns).toHaveLength(2);
  });

  it("still returns Cloudinary when the API URL is invalid", () => {
    const patterns = buildProductImageRemotePatterns(":::invalid:::");

    expect(patterns).toEqual([
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
        pathname: LOCAL_UPLOADS_PATHNAME,
      },
      {
        protocol: "https",
        hostname: CLOUDINARY_IMAGE_HOST,
        pathname: "/**",
      },
    ]);
  });

  it("derives uploads access from a non-default API host without hard-coding production", () => {
    const patterns = buildProductImageRemotePatterns(
      "https://api.example.test/api/v1",
    );

    expect(patterns).toContainEqual({
      protocol: "https",
      hostname: "api.example.test",
      pathname: LOCAL_UPLOADS_PATHNAME,
    });
  });
});
