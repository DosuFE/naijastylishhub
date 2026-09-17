import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { Role } from '../../common/enums/role.enum';
import { EmailPreviewStore } from '../notifications/email-preview.store';
import { SmsPreviewStore } from '../notifications/sms-preview.store';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DevOnlyGuard } from './guards/dev-only.guard';
import { PhoneVerificationService } from './phone-verification/phone-verification.service';

describe('AuthController — phone verification preview (Phase 2.2.10.4)', () => {
  let controller: AuthController;
  let smsPreviewStore: SmsPreviewStore;

  const userId = '11111111-1111-1111-1111-111111111111';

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
    smsPreviewStore = module.get(SmsPreviewStore);
    smsPreviewStore.clear();
  });

  it('returns the latest captured phone OTP preview in development', async () => {
    smsPreviewStore.captureOtp({
      userId,
      toPhone: '+2348031234567',
      code: '482910',
      expiresInMinutes: 10,
    });

    const result = await controller.getPhoneVerificationPreview(userId);

    expect(result.data.code).toBe('482910');
    expect(result.data.expiresInMinutes).toBe(10);
    expect(result.data).not.toHaveProperty('toPhone');
  });

  it('returns 404 when no preview exists for the account', async () => {
    await expect(
      controller.getPhoneVerificationPreview(userId),
    ).rejects.toThrow(NotFoundException);
  });
});

describe('AuthController — phone verification throttling (Phase 2.2.10.4)', () => {
  const readThrottle = (methodName: keyof AuthController) => {
    const handler = AuthController.prototype[methodName] as (
      ...args: unknown[]
    ) => unknown;

    return {
      limit: Reflect.getMetadata('THROTTLER:LIMITdefault', handler),
      ttl: Reflect.getMetadata('THROTTLER:TTLdefault', handler),
    };
  };

  it('applies route-specific throttling to phone verification endpoints', () => {
    expect(readThrottle('sendPhoneVerificationOtp')).toEqual({
      limit: 3,
      ttl: 3_600_000,
    });
    expect(readThrottle('confirmPhoneVerificationOtp')).toEqual({
      limit: 10,
      ttl: 60_000,
    });
    expect(readThrottle('resendPhoneVerificationOtp')).toEqual({
      limit: 3,
      ttl: 3_600_000,
    });
  });
});

describe('DevOnlyGuard — phone preview (Phase 2.2.10.4)', () => {
  it('blocks phone preview outside development and test', () => {
    const guard = new DevOnlyGuard({
      get: jest.fn().mockReturnValue('production'),
    } as unknown as ConfigService);

    expect(() => guard.canActivate({} as never)).toThrow(NotFoundException);
  });
});
