import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerModule, ThrottlerStorageService } from '@nestjs/throttler';

import { EmailPreviewStore } from '../notifications/email-preview.store';
import { SmsPreviewStore } from '../notifications/sms-preview.store';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PhoneVerificationService } from './phone-verification/phone-verification.service';

describe('AuthController — password reset throttling (Phase 2.2.7.8)', () => {
  it('applies route-specific throttling to forgot-password and reset-password', () => {
    const forgotLimit = Reflect.getMetadata(
      'THROTTLER:LIMITdefault',
      AuthController.prototype.forgotPassword,
    );
    const forgotTtl = Reflect.getMetadata(
      'THROTTLER:TTLdefault',
      AuthController.prototype.forgotPassword,
    );
    const resetLimit = Reflect.getMetadata(
      'THROTTLER:LIMITdefault',
      AuthController.prototype.resetPassword,
    );
    const resetTtl = Reflect.getMetadata(
      'THROTTLER:TTLdefault',
      AuthController.prototype.resetPassword,
    );

    expect(forgotLimit).toBe(3);
    expect(forgotTtl).toBe(3_600_000);
    expect(resetLimit).toBe(10);
    expect(resetTtl).toBe(60_000);
  });
});

describe('AuthController — password reset (Phase 2.2.7.8)', () => {
  let controller: AuthController;
  let authService: jest.Mocked<
    Pick<AuthService, 'forgotPassword' | 'resetPassword'>
  >;
  let emailPreviewStore: EmailPreviewStore;

  beforeEach(async () => {
    authService = {
      forgotPassword: jest.fn().mockResolvedValue({
        message:
          'If an account exists with this email, a password reset link has been sent.',
      }),
      resetPassword: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRoot({
          throttlers: [{ name: 'default', ttl: 60_000, limit: 100 }],
        }),
      ],
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        EmailPreviewStore,
        SmsPreviewStore,
        {
          provide: PhoneVerificationService,
          useValue: {},
        },
        ThrottlerStorageService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              const values: Record<string, unknown> = {
                'app.environment': 'development',
                'app.port': 5000,
                'app.apiPrefix': 'api',
                'app.apiVersion': '1',
              };

              return values[key] ?? defaultValue;
            }),
          },
        },
      ],
    }).compile();

    controller = module.get(AuthController);
    emailPreviewStore = module.get(EmailPreviewStore);
    emailPreviewStore.clear();
  });

  it('returns a generic forgot-password response without leaking account details', async () => {
    const result = await controller.forgotPassword({
      email: 'user@example.com',
    });

    expect(authService.forgotPassword).toHaveBeenCalledWith('user@example.com');
    expect(result).toEqual({
      message:
        'If an account exists with this email, a password reset link has been sent.',
      data: null,
    });
    expect(JSON.stringify(result)).not.toContain('user@example.com');
  });

  it('returns success without issuing tokens after reset-password', async () => {
    const result = await controller.resetPassword({
      token: 'secure-password-reset-token-value-1234567890',
      newPassword: 'NewPassword456!',
    });

    expect(authService.resetPassword).toHaveBeenCalledWith(
      'secure-password-reset-token-value-1234567890',
      'NewPassword456!',
    );
    expect(result).toEqual({
      message: 'Password reset successfully. Please sign in again.',
      data: null,
    });
    expect(result.data).toBeNull();
  });

  it('returns the latest captured password reset preview in development', async () => {
    emailPreviewStore.capturePasswordResetEmail({
      to: 'user@example.com',
      resetUrl:
        'http://localhost:3000/reset-password?token=preview-reset-token',
      subject: 'Reset your password',
    });

    const result = await controller.getPasswordResetPreview({
      email: 'user@example.com',
    });

    expect(result.data.resetUrl).toContain('preview-reset-token');
    expect(result.data.apiResetEndpoint).toBe(
      'http://localhost:5000/api/v1/auth/reset-password',
    );
  });

  it('returns 404 when no password reset preview exists for the email', async () => {
    await expect(
      controller.getPasswordResetPreview({
        email: 'missing@example.com',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
