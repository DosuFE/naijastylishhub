import { sanitizeRequestUrl } from './safe-request-url.util';

describe('sanitizeRequestUrl (Phase 2.2.7.9)', () => {
  it('redacts token query parameters from auth verification URLs', () => {
    expect(
      sanitizeRequestUrl('/api/v1/auth/verify-email?token=super-secret-token'),
    ).toBe('/api/v1/auth/verify-email?token=%5BREDACTED%5D');
  });

  it('leaves URLs without sensitive parameters unchanged', () => {
    const url = '/api/v1/auth/login';

    expect(sanitizeRequestUrl(url)).toBe(url);
  });

  it('preserves non-sensitive query parameters', () => {
    expect(
      sanitizeRequestUrl('/api/v1/auth/verify-email?foo=bar&token=secret'),
    ).toBe('/api/v1/auth/verify-email?foo=bar&token=%5BREDACTED%5D');
  });
});
