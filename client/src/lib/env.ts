import { z } from "zod";

const LOCAL_HOST_PATTERNS = [
  /^https?:\/\/localhost\b/i,
  /^https?:\/\/127\.0\.0\.1\b/i,
  /^https?:\/\/0\.0\.0\.0\b/i,
];

function isDisallowedProductionHost(value: string): boolean {
  return LOCAL_HOST_PATTERNS.some((pattern) => pattern.test(value.trim()));
}

const developmentPublicEnvSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url().default("http://localhost:5000/api/v1"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
});

const productionPublicEnvSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .string()
    .url("NEXT_PUBLIC_API_URL must be a valid absolute URL")
    .refine(
      (value) => !isDisallowedProductionHost(value),
      "NEXT_PUBLIC_API_URL must not use localhost in production",
    ),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url("NEXT_PUBLIC_SITE_URL must be a valid absolute URL")
    .refine(
      (value) => !isDisallowedProductionHost(value),
      "NEXT_PUBLIC_SITE_URL must not use localhost in production",
    ),
});

const isProduction = process.env.NODE_ENV === "production";
const publicEnvSchema = isProduction
  ? productionPublicEnvSchema
  : developmentPublicEnvSchema;

const parsed = publicEnvSchema.safeParse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
});

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  throw new Error(`Invalid public environment variables:\n${details}`);
}

export const env = parsed.data;
