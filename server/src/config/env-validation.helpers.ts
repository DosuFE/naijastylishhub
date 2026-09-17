const LOCAL_HOST_PATTERNS = [
  /^https?:\/\/localhost\b/i,
  /^https?:\/\/127\.0\.0\.1\b/i,
  /^https?:\/\/0\.0\.0\.0\b/i,
];

const JWT_PLACEHOLDER_PATTERNS = [
  /change-me/i,
  /your-secret/i,
  /\bexample\b/i,
  /\bplaceholder\b/i,
  /test-secret/i,
  /development-secret/i,
  /replace-me/i,
  /replace-with-at-least-32-characters/i,
];

export function parseCommaSeparatedOrigins(
  value: string | undefined,
): string[] {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function normalizeFrontendUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function isLocalhostUrl(value: string): boolean {
  return LOCAL_HOST_PATTERNS.some((pattern) => pattern.test(value.trim()));
}

export function isJwtPlaceholderSecret(value: string): boolean {
  const normalized = value.trim();

  return JWT_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function resolveCorsOriginOption(
  corsOrigins: string[],
  isProduction: boolean,
): string[] | true {
  if (corsOrigins.length > 0) {
    return corsOrigins;
  }

  if (isProduction) {
    throw new Error(
      'CORS_ORIGINS must contain at least one origin when NODE_ENV=production.',
    );
  }

  return true;
}

export function resolveSwaggerEnabled(
  nodeEnv: string,
  explicitValue: string | undefined,
): boolean {
  if (explicitValue === 'true') {
    return true;
  }

  if (explicitValue === 'false') {
    return false;
  }

  return nodeEnv !== 'production';
}

export function isGoogleOAuthConfigured(
  clientId: string | undefined,
  clientSecret: string | undefined,
): boolean {
  return Boolean(clientId?.trim() && clientSecret?.trim());
}

export function isFacebookOAuthConfigured(
  appId: string | undefined,
  appSecret: string | undefined,
): boolean {
  return Boolean(appId?.trim() && appSecret?.trim());
}

export type EmailProvider = 'preview' | 'resend';

export function resolveEmailProvider(
  nodeEnv: string,
  explicitValue: string | undefined,
): EmailProvider {
  if (explicitValue === 'preview' || explicitValue === 'resend') {
    return explicitValue;
  }

  return nodeEnv === 'production' ? 'resend' : 'preview';
}

export function isValidEmailFrom(value: string): boolean {
  const trimmed = value.trim();

  if (!trimmed) {
    return false;
  }

  const displayFormat = /^.+<\s*([^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)\s*>$/;
  const emailOnly = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  return displayFormat.test(trimmed) || emailOnly.test(trimmed);
}
