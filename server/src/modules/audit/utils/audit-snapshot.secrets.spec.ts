import { AddressType } from '../../../common/enums/user.enum';
import {
  captureAddressAuditState,
  captureProfileAuditState,
  sanitizeAuditState,
} from './audit-snapshot.util';

describe('Audit snapshot secret sanitization (Phase 2.2.10.5)', () => {
  const forbiddenKeys = [
    'password',
    'passwordHash',
    'refreshToken',
    'accessToken',
    'token',
    'authorization',
    'secret',
    'providerId',
    'code',
    'otp',
    'otpCode',
    'rawCode',
    'verificationCode',
    'sessionSecret',
  ];

  it.each(forbiddenKeys)('strips forbidden audit key %s', (key) => {
    expect(
      sanitizeAuditState({
        firstName: 'Ada',
        [key]: 'leaked-value',
      }),
    ).toEqual({ firstName: 'Ada' });
  });

  it('never includes phone numbers in address audit snapshots', () => {
    const snapshot = captureAddressAuditState({
      label: 'Home',
      type: AddressType.SHIPPING,
      recipientName: 'Ada Okafor',
      city: 'Lekki',
      state: 'Lagos',
      country: 'Nigeria',
      isDefault: true,
    });

    expect(JSON.stringify(snapshot)).not.toContain('+234');
    expect(snapshot).not.toHaveProperty('phone');
  });

  it('captures avatarPublicId in profile snapshots without resolved URLs', () => {
    const snapshot = captureProfileAuditState({
      id: '11111111-1111-1111-1111-111111111111',
      firstName: 'Ada',
      lastName: 'Okafor',
      phone: '+2348031234567',
      gender: 'undisclosed' as never,
      dateOfBirth: null,
      acceptsMarketingEmails: true,
      isPhoneVerified: false,
      avatarUrl:
        'https://cdn.example.com/users/11111111-1111-1111-1111-111111111111/avatar.webp',
    });

    expect(snapshot.avatarPublicId).toBe(
      'users/11111111-1111-1111-1111-111111111111/avatar.webp',
    );
    expect(JSON.stringify(snapshot)).not.toContain('https://cdn.example.com');
  });

  it('strips OTP-like keys even when nested values are present in sanitize input', () => {
    const sanitized = sanitizeAuditState({
      isPhoneVerified: false,
      code: '482910',
      otp: '482910',
      verificationCode: '482910',
    });

    expect(sanitized).toEqual({ isPhoneVerified: false });
    expect(JSON.stringify(sanitized)).not.toContain('482910');
  });

  it('recursively strips forbidden keys from nested plain objects', () => {
    const sanitized = sanitizeAuditState({
      profile: {
        firstName: 'Ada',
        passwordHash: 'secret-hash',
        nested: {
          refreshToken: 'refresh-token',
          city: 'Lekki',
        },
      },
    });

    expect(sanitized).toEqual({
      profile: {
        firstName: 'Ada',
        nested: {
          city: 'Lekki',
        },
      },
    });
    expect(JSON.stringify(sanitized)).not.toMatch(/secret-hash|refresh-token/);
  });

  it('does not recurse into arrays', () => {
    const sanitized = sanitizeAuditState({
      tags: [{ password: 'still-present' }],
    });

    expect(sanitized).toEqual({
      tags: [{ password: 'still-present' }],
    });
  });
});
