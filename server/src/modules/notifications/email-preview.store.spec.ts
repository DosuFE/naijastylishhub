import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { EmailPreviewStore } from './email-preview.store';

describe('EmailPreviewStore (dev email preview)', () => {
  let store: EmailPreviewStore;
  let environment = 'development';

  beforeEach(async () => {
    environment = 'development';

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailPreviewStore,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              if (key === 'app.environment') {
                return environment;
              }

              return defaultValue;
            }),
          },
        },
      ],
    }).compile();

    store = module.get(EmailPreviewStore);
    store.clear();
  });

  it('captures the latest verification preview in development', () => {
    store.captureVerificationEmail({
      to: 'User@Example.com',
      verificationUrl:
        'http://localhost:3000/verify-email?token=dev-preview-token',
      subject: 'Verify your email',
    });

    const preview = store.getVerificationPreview('user@example.com');

    expect(preview).toEqual(
      expect.objectContaining({
        to: 'user@example.com',
        verificationUrl:
          'http://localhost:3000/verify-email?token=dev-preview-token',
      }),
    );
  });

  it('does not capture previews in production', () => {
    environment = 'production';

    store.captureVerificationEmail({
      to: 'user@example.com',
      verificationUrl: 'http://localhost:3000/verify-email?token=hidden-token',
      subject: 'Verify your email',
    });

    expect(store.getVerificationPreview('user@example.com')).toBeNull();
  });

  it('does not return previews in production', () => {
    store.captureVerificationEmail({
      to: 'user@example.com',
      verificationUrl:
        'http://localhost:3000/verify-email?token=dev-preview-token',
      subject: 'Verify your email',
    });

    environment = 'production';

    expect(store.getVerificationPreview('user@example.com')).toBeNull();
  });

  it('replaces the previous preview when a new verification email is captured', () => {
    store.captureVerificationEmail({
      to: 'user@example.com',
      verificationUrl: 'http://localhost:3000/verify-email?token=first-token',
      subject: 'Verify your email',
    });

    store.captureVerificationEmail({
      to: 'user@example.com',
      verificationUrl: 'http://localhost:3000/verify-email?token=second-token',
      subject: 'Verify your email',
    });

    expect(
      store.getVerificationPreview('user@example.com')?.verificationUrl,
    ).toBe('http://localhost:3000/verify-email?token=second-token');
  });

  it('captures the latest password reset preview in development', () => {
    store.capturePasswordResetEmail({
      to: 'User@Example.com',
      resetUrl:
        'http://localhost:3000/reset-password?token=dev-reset-preview-token',
      subject: 'Reset your password',
    });

    const preview = store.getPasswordResetPreview('user@example.com');

    expect(preview).toEqual(
      expect.objectContaining({
        to: 'user@example.com',
        resetUrl:
          'http://localhost:3000/reset-password?token=dev-reset-preview-token',
      }),
    );
  });

  it('does not capture password reset previews in production', () => {
    environment = 'production';

    store.capturePasswordResetEmail({
      to: 'user@example.com',
      resetUrl: 'http://localhost:3000/reset-password?token=hidden-reset-token',
      subject: 'Reset your password',
    });

    expect(store.getPasswordResetPreview('user@example.com')).toBeNull();
  });

  it('replaces the previous password reset preview when a new email is captured', () => {
    store.capturePasswordResetEmail({
      to: 'user@example.com',
      resetUrl: 'http://localhost:3000/reset-password?token=first-reset-token',
      subject: 'Reset your password',
    });

    store.capturePasswordResetEmail({
      to: 'user@example.com',
      resetUrl: 'http://localhost:3000/reset-password?token=second-reset-token',
      subject: 'Reset your password',
    });

    expect(store.getPasswordResetPreview('user@example.com')?.resetUrl).toBe(
      'http://localhost:3000/reset-password?token=second-reset-token',
    );
  });
});
