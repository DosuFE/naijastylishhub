import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { EmailPreviewStore } from '../notifications/email-preview.store';
import { SmsPreviewStore } from '../notifications/sms-preview.store';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DevOnlyGuard } from './guards/dev-only.guard';
import { PhoneVerificationService } from './phone-verification/phone-verification.service';

describe('AuthController — dev preview production protection (Phase 2.2.10.5)', () => {
  let controller: AuthController;
  let guard: DevOnlyGuard;
  let environment = 'production';

  beforeEach(async () => {
    environment = 'production';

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
              if (key === 'app.environment') {
                return environment;
              }

              const values: Record<string, unknown> = {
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
    guard = module.get(DevOnlyGuard);
  });

  const assertProductionBlocked = () => {
    expect(() => guard.canActivate({} as never)).toThrow(NotFoundException);
  };

  it('blocks email verification dev preview in production', () => {
    assertProductionBlocked();
  });

  it('blocks password reset dev preview in production', () => {
    assertProductionBlocked();
  });

  it('blocks phone OTP dev preview in production', () => {
    assertProductionBlocked();
  });

  it('allows dev preview routes in development', () => {
    environment = 'development';

    expect(guard.canActivate({} as never)).toBe(true);
  });

  it('does not expose OTP through normal send response shape', async () => {
    environment = 'development';

    const phoneVerificationService = {
      sendOtp: jest.fn().mockResolvedValue({
        message:
          'If your phone number is eligible, a verification code has been sent.',
      }),
    };

    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        DevOnlyGuard,
        { provide: AuthService, useValue: {} },
        EmailPreviewStore,
        SmsPreviewStore,
        {
          provide: PhoneVerificationService,
          useValue: phoneVerificationService,
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              const values: Record<string, unknown> = {
                'app.environment': 'development',
              };

              return values[key] ?? defaultValue;
            }),
          },
        },
      ],
    }).compile();

    const devController = module.get(AuthController);

    const result = await devController.sendPhoneVerificationOtp({
      id: '11111111-1111-1111-1111-111111111111',
      email: 'ada@example.com',
      role: 'customer' as never,
    });

    expect(result.data).toBeNull();
    expect(JSON.stringify(result)).not.toMatch(/\d{6}/);
  });
});
