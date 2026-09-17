import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { EmailPreviewStore } from '../notifications/email-preview.store';
import { SmsPreviewStore } from '../notifications/sms-preview.store';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DevOnlyGuard } from './guards/dev-only.guard';
import { PhoneVerificationService } from './phone-verification/phone-verification.service';

describe('AuthController — dev verification preview', () => {
  let controller: AuthController;
  let emailPreviewStore: EmailPreviewStore;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        DevOnlyGuard,
        {
          provide: AuthService,
          useValue: {},
        },
        EmailPreviewStore,
        SmsPreviewStore,
        {
          provide: PhoneVerificationService,
          useValue: {},
        },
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

  it('returns the latest captured verification preview in development', async () => {
    emailPreviewStore.captureVerificationEmail({
      to: 'user@example.com',
      verificationUrl:
        'http://localhost:3000/verify-email?token=preview-token-value',
      subject: 'Verify your email',
    });

    const result = await controller.getVerificationEmailPreview({
      email: 'user@example.com',
    });

    expect(result.data.verificationUrl).toContain('preview-token-value');
    expect(result.data.apiVerifyUrl).toBe(
      'http://localhost:5000/api/v1/auth/verify-email?token=preview-token-value',
    );
  });

  it('returns 404 when no preview exists for the email', async () => {
    await expect(
      controller.getVerificationEmailPreview({
        email: 'missing@example.com',
      }),
    ).rejects.toThrow(NotFoundException);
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

  it('returns 404 for dev preview routes in production via DevOnlyGuard', () => {
    const guard = new DevOnlyGuard({
      get: jest.fn().mockReturnValue('production'),
    } as never);

    expect(() => guard.canActivate({} as never)).toThrow(NotFoundException);
  });
});
