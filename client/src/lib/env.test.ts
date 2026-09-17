import { afterEach, describe, expect, it, vi } from "vitest";

describe("public env validation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("allows localhost defaults in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    delete process.env.NEXT_PUBLIC_API_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;

    const { env } = await import("@/lib/env");

    expect(env.NEXT_PUBLIC_API_URL).toBe("http://localhost:5000/api/v1");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("rejects localhost URLs in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:5000/api/v1");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://app.example.com");

    await expect(import("@/lib/env")).rejects.toThrow(
      /NEXT_PUBLIC_API_URL must not use localhost/i,
    );
  });

  it("accepts explicit production URLs", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com/api/v1");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://app.example.com");

    const { env } = await import("@/lib/env");

    expect(env.NEXT_PUBLIC_API_URL).toBe("https://api.example.com/api/v1");
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("https://app.example.com");
  });
});
