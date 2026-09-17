import {
  isFacebookOAuthConfigured,
  isGoogleOAuthConfigured,
  isJwtPlaceholderSecret,
  isLocalhostUrl,
  isValidEmailFrom,
  normalizeFrontendUrl,
  parseCommaSeparatedOrigins,
  resolveCorsOriginOption,
  resolveEmailProvider,
  resolveSwaggerEnabled,
} from './env-validation.helpers';

describe('env-validation.helpers', () => {
  describe('parseCommaSeparatedOrigins', () => {
    it('parses and trims multiple origins', () => {
      expect(
        parseCommaSeparatedOrigins(
          'https://app.example.com, https://www.example.com ',
        ),
      ).toEqual(['https://app.example.com', 'https://www.example.com']);
    });

    it('filters empty entries', () => {
      expect(parseCommaSeparatedOrigins('https://app.example.com,, ')).toEqual([
        'https://app.example.com',
      ]);
    });
  });

  describe('normalizeFrontendUrl', () => {
    it('removes trailing slashes', () => {
      expect(normalizeFrontendUrl('https://app.example.com/')).toBe(
        'https://app.example.com',
      );
    });
  });

  describe('resolveCorsOriginOption', () => {
    it('returns configured origins in production', () => {
      expect(
        resolveCorsOriginOption(['https://app.example.com'], true),
      ).toEqual(['https://app.example.com']);
    });

    it('throws in production when no origins are configured', () => {
      expect(() => resolveCorsOriginOption([], true)).toThrow(
        /CORS_ORIGINS must contain at least one origin/i,
      );
    });

    it('allows permissive development fallback when origins are missing', () => {
      expect(resolveCorsOriginOption([], false)).toBe(true);
    });
  });

  describe('resolveSwaggerEnabled', () => {
    it('enables Swagger by default outside production', () => {
      expect(resolveSwaggerEnabled('development', undefined)).toBe(true);
      expect(resolveSwaggerEnabled('test', undefined)).toBe(true);
    });

    it('disables Swagger by default in production', () => {
      expect(resolveSwaggerEnabled('production', undefined)).toBe(false);
    });

    it('respects explicit SWAGGER_ENABLED overrides', () => {
      expect(resolveSwaggerEnabled('production', 'true')).toBe(true);
      expect(resolveSwaggerEnabled('development', 'false')).toBe(false);
    });
  });

  describe('JWT placeholder detection', () => {
    it('detects obvious placeholder secrets', () => {
      expect(
        isJwtPlaceholderSecret(
          'replace-with-at-least-32-characters-access-secret',
        ),
      ).toBe(true);
      expect(
        isJwtPlaceholderSecret('change-me-please-use-a-real-secret-value'),
      ).toBe(true);
    });

    it('allows legitimate secrets', () => {
      expect(
        isJwtPlaceholderSecret(
          'xK9mP2vL8nQ4rT6wY1zA3bC5dE7fG0hJ2kM4nP6qR8sT0uV',
        ),
      ).toBe(false);
    });
  });

  describe('OAuth configuration detection', () => {
    it('requires both client id and secret for Google', () => {
      expect(isGoogleOAuthConfigured('google-id', 'google-secret')).toBe(true);
      expect(isGoogleOAuthConfigured('google-id', '')).toBe(false);
      expect(isGoogleOAuthConfigured('', '')).toBe(false);
    });

    it('requires both app id and secret for Facebook', () => {
      expect(isFacebookOAuthConfigured('fb-id', 'fb-secret')).toBe(true);
      expect(isFacebookOAuthConfigured('fb-id', undefined)).toBe(false);
    });
  });

  describe('isLocalhostUrl', () => {
    it('detects localhost-style URLs', () => {
      expect(isLocalhostUrl('http://localhost:3000')).toBe(true);
      expect(isLocalhostUrl('http://127.0.0.1:3000')).toBe(true);
      expect(isLocalhostUrl('https://app.example.com')).toBe(false);
    });
  });

  describe('resolveEmailProvider', () => {
    it('defaults to preview outside production', () => {
      expect(resolveEmailProvider('development', undefined)).toBe('preview');
      expect(resolveEmailProvider('test', undefined)).toBe('preview');
    });

    it('defaults to resend in production', () => {
      expect(resolveEmailProvider('production', undefined)).toBe('resend');
    });

    it('respects explicit EMAIL_PROVIDER overrides', () => {
      expect(resolveEmailProvider('development', 'resend')).toBe('resend');
      expect(resolveEmailProvider('production', 'preview')).toBe('preview');
    });
  });

  describe('isValidEmailFrom', () => {
    it('accepts plain email and display-name formats', () => {
      expect(isValidEmailFrom('no-reply@example.com')).toBe(true);
      expect(isValidEmailFrom('NaijaStyleHub <no-reply@example.com>')).toBe(
        true,
      );
    });

    it('rejects invalid sender values', () => {
      expect(isValidEmailFrom('')).toBe(false);
      expect(isValidEmailFrom('not-an-email')).toBe(false);
    });
  });
});
