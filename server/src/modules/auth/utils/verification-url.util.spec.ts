import { ConfigService } from '@nestjs/config';

import {
  buildApiVerificationUrl,
  extractVerificationToken,
} from './verification-url.util';

describe('verification-url.util', () => {
  const configService = {
    get: jest.fn((key: string, defaultValue?: unknown) => {
      const values: Record<string, unknown> = {
        'app.port': 5000,
        'app.apiPrefix': 'api',
        'app.apiVersion': '1',
      };

      return values[key] ?? defaultValue;
    }),
  } as unknown as ConfigService;

  it('extracts the raw token from a verification URL', () => {
    expect(
      extractVerificationToken(
        'http://localhost:3000/verify-email?token=abc123',
      ),
    ).toBe('abc123');
  });

  it('builds the API verification URL from the raw token', () => {
    expect(buildApiVerificationUrl(configService, 'abc123')).toBe(
      'http://localhost:5000/api/v1/auth/verify-email?token=abc123',
    );
  });
});
