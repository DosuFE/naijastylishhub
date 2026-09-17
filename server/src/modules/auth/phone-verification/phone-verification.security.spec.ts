import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { Role } from '../../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../../common/interfaces/authenticated-user.interface';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { AuditLogService } from '../../audit/audit-log.service';
import {
  SmsDeliveryUnavailableError,
  SmsService,
} from '../../notifications/sms.service';
import { User } from '../../users/entities/user.entity';
import { UserRepository } from '../../users/repositories/user.repository';
import * as verificationTokenUtil from '../utils/verification-token.util';
import {
  phoneVerificationAttemptsKey,
  phoneVerificationCodeKey,
  phoneVerificationCooldownKey,
  phoneVerificationLockoutKey,
  phoneVerificationUserKey,
} from './phone-verification.constants';
import { PhoneVerificationService } from './phone-verification.service';
import { hashVerificationToken } from '../utils/verification-token.util';

describe('PhoneVerificationService — security (Phase 2.2.10.5)', () => {
  let service: PhoneVerificationService;
  let userRepository: jest.Mocked<
    Pick<UserRepository, 'findById' | 'setPhoneVerified'>
  >;
  let sendOtpSpy: jest.Mock;
  let redis: {
    get: jest.Mock;
    getDel: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
    incr: jest.Mock;
    expire: jest.Mock;
    exists: jest.Mock;
  };

  const userId = '11111111-1111-1111-1111-111111111111';
  const rawCode = '482910';
  const codeHash = hashVerificationToken(rawCode);

  const actor: AuthenticatedUser = {
    id: userId,
    email: 'ada@example.com',
    role: Role.CUSTOMER,
  };

  const eligibleUser = {
    id: userId,
    phone: '+2348031234567',
    isPhoneVerified: false,
    isActive: true,
    isBlocked: false,
  } as User;

  beforeEach(async () => {
    redis = {
      get: jest.fn(),
      getDel: jest.fn(),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
      incr: jest.fn(),
      expire: jest.fn().mockResolvedValue(1),
      exists: jest.fn().mockResolvedValue(0),
    };

    userRepository = {
      findById: jest.fn(),
      setPhoneVerified: jest.fn().mockResolvedValue(undefined),
    };

    sendOtpSpy = jest.fn().mockResolvedValue(undefined);

    jest
      .spyOn(verificationTokenUtil, 'generateOtpCode')
      .mockReturnValue(rawCode);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PhoneVerificationService,
        {
          provide: RedisService,
          useValue: { getClient: () => redis },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              const values: Record<string, unknown> = {
                'phone.otpTtlSeconds': 600,
                'phone.otpMaxAttempts': 5,
                'phone.otpLockoutSeconds': 900,
                'phone.otpResendCooldownSeconds': 60,
                'phone.otpLength': 6,
                'phone.smsProvider': 'console',
              };

              return values[key] ?? defaultValue;
            }),
          },
        },
        { provide: UserRepository, useValue: userRepository },
        {
          provide: AuditLogService,
          useValue: {
            recordAfterMutation: jest.fn(async (write) => write()),
            recordPhoneVerified: jest
              .fn()
              .mockResolvedValue({ id: 'audit-id' }),
          },
        },
        {
          provide: SmsService,
          useValue: { sendOtp: sendOtpSpy },
        },
      ],
    }).compile();

    service = module.get(PhoneVerificationService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not lock out before the maximum failed attempts', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(codeHash);

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      redis.incr.mockResolvedValueOnce(attempt);

      await expect(service.confirmOtp(actor, '000000')).rejects.toThrow(
        BadRequestException,
      );

      expect(redis.set).not.toHaveBeenCalledWith(
        phoneVerificationLockoutKey(userId),
        '1',
        expect.anything(),
      );
    }
  });

  it('activates lockout on the fifth failed attempt', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(codeHash);
    redis.incr.mockResolvedValue(5);

    await expect(service.confirmOtp(actor, '000000')).rejects.toThrow(
      BadRequestException,
    );

    expect(redis.set).toHaveBeenCalledWith(
      phoneVerificationLockoutKey(userId),
      '1',
      { EX: 900 },
    );
  });

  it('rolls back all OTP keys when SMS delivery fails', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    sendOtpSpy.mockRejectedValue(new SmsDeliveryUnavailableError());
    redis.get.mockImplementation(async (key: string) =>
      key === phoneVerificationUserKey(userId) ? codeHash : null,
    );

    await expect(service.sendOtp(actor)).rejects.toThrow(
      ServiceUnavailableException,
    );

    expect(redis.del).toHaveBeenCalledWith([
      phoneVerificationUserKey(userId),
      phoneVerificationAttemptsKey(userId),
      phoneVerificationCooldownKey(userId),
      phoneVerificationCodeKey(codeHash),
    ]);
  });

  it('never stores raw OTP values in Redis', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);

    await service.sendOtp(actor);

    const serializedCalls = JSON.stringify(redis.set.mock.calls);
    expect(serializedCalls).not.toContain(rawCode);
    expect(serializedCalls).toContain(phoneVerificationCodeKey(codeHash));
  });

  it('invalidates OTP state after phone change', async () => {
    const storedHash = hashVerificationToken('123456');
    redis.get.mockResolvedValue(storedHash);

    await service.invalidateOtpState(userId);

    expect(redis.del).toHaveBeenCalledWith([
      phoneVerificationUserKey(userId),
      phoneVerificationAttemptsKey(userId),
      phoneVerificationCooldownKey(userId),
      phoneVerificationCodeKey(storedHash),
    ]);
  });

  it('prevents OTP replay after successful confirmation', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValueOnce(codeHash);
    redis.getDel.mockResolvedValueOnce(userId);

    await service.confirmOtp(actor, rawCode);

    redis.get.mockResolvedValue(null);

    await expect(service.confirmOtp(actor, rawCode)).rejects.toThrow(
      BadRequestException,
    );
  });
});
