import {
  BadRequestException,
  HttpException,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { Role } from '../../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../../common/interfaces/authenticated-user.interface';
import { AuditAction } from '../../../common/enums/audit.enum';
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
  PHONE_OTP_ALREADY_VERIFIED_MESSAGE,
  PHONE_OTP_COOLDOWN_MESSAGE,
  PHONE_OTP_INVALID_MESSAGE,
  PHONE_OTP_LOCKOUT_MESSAGE,
  PHONE_OTP_NO_PHONE_MESSAGE,
  PHONE_OTP_SEND_MESSAGE,
  phoneVerificationAttemptsKey,
  phoneVerificationCodeKey,
  phoneVerificationCooldownKey,
  phoneVerificationLockoutKey,
  phoneVerificationUserKey,
} from './phone-verification.constants';
import { PhoneVerificationService } from './phone-verification.service';
import { hashVerificationToken } from '../utils/verification-token.util';
import { ConfirmPhoneOtpDto } from '../dto/confirm-phone-otp.dto';
import { validate } from 'class-validator';

describe('PhoneVerificationService (Phase 2.2.10.4)', () => {
  let service: PhoneVerificationService;
  let userRepository: jest.Mocked<
    Pick<UserRepository, 'findById' | 'setPhoneVerified'>
  >;
  let auditLogService: jest.Mocked<
    Pick<AuditLogService, 'recordAfterMutation' | 'recordPhoneVerified'>
  >;
  let sendOtpSpy: jest.SpyInstance;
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
  const otherUserId = '22222222-2222-2222-2222-222222222222';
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
      incr: jest.fn().mockResolvedValue(1),
      expire: jest.fn().mockResolvedValue(1),
      exists: jest.fn().mockResolvedValue(0),
    };

    userRepository = {
      findById: jest.fn(),
      setPhoneVerified: jest.fn().mockResolvedValue(undefined),
    };

    auditLogService = {
      recordAfterMutation: jest.fn(async (write) => write()),
      recordPhoneVerified: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    };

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
          useValue: auditLogService,
        },
        {
          provide: SmsService,
          useValue: {
            sendOtp: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get(PhoneVerificationService);
    sendOtpSpy = jest.spyOn(module.get(SmsService), 'sendOtp');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('requires a phone number before sending OTP', async () => {
    userRepository.findById.mockResolvedValue({
      ...eligibleUser,
      phone: null,
    } as User);

    await expect(service.sendOtp(actor)).rejects.toThrow(
      new BadRequestException(PHONE_OTP_NO_PHONE_MESSAGE),
    );
  });

  it('rejects send when the phone is already verified', async () => {
    userRepository.findById.mockResolvedValue({
      ...eligibleUser,
      isPhoneVerified: true,
    } as User);

    await expect(service.sendOtp(actor)).rejects.toThrow(
      new BadRequestException(PHONE_OTP_ALREADY_VERIFIED_MESSAGE),
    );
  });

  it('rejects send for blocked or inactive users', async () => {
    userRepository.findById.mockResolvedValue({
      ...eligibleUser,
      isBlocked: true,
    } as User);

    await expect(service.sendOtp(actor)).rejects.toThrow(BadRequestException);
  });

  it('generates a six-digit OTP and stores only the hash in Redis', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);

    const result = await service.sendOtp(actor);

    expect(result.message).toBe(PHONE_OTP_SEND_MESSAGE);
    expect(verificationTokenUtil.generateOtpCode).toHaveBeenCalledWith(6);
    expect(redis.set).toHaveBeenCalledWith(
      phoneVerificationCodeKey(codeHash),
      userId,
      { EX: 600 },
    );
    expect(redis.set).toHaveBeenCalledWith(
      phoneVerificationUserKey(userId),
      codeHash,
      { EX: 600 },
    );
    expect(JSON.stringify(redis.set.mock.calls)).not.toContain(rawCode);
  });

  it('sends the raw OTP only through SmsService', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);

    await service.sendOtp(actor);

    expect(sendOtpSpy).toHaveBeenCalledWith({
      userId,
      toPhone: eligibleUser.phone,
      code: rawCode,
      expiresInMinutes: 10,
    });
  });

  it('invalidates the previous OTP when resending', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    const previousHash = hashVerificationToken('111111');
    redis.get.mockResolvedValueOnce(previousHash);

    await service.resendOtp(actor);

    expect(redis.del).toHaveBeenCalledWith(
      phoneVerificationCodeKey(previousHash),
    );
  });

  it('rejects resend while cooldown is active', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.exists.mockImplementation(async (key: string) =>
      key === phoneVerificationCooldownKey(userId) ? 1 : 0,
    );

    await expect(service.resendOtp(actor)).rejects.toThrow(
      new HttpException(
        PHONE_OTP_COOLDOWN_MESSAGE,
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  });

  it('rejects send while lockout is active', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.exists.mockImplementation(async (key: string) =>
      key === phoneVerificationLockoutKey(userId) ? 1 : 0,
    );

    await expect(service.sendOtp(actor)).rejects.toThrow(
      new HttpException(
        PHONE_OTP_LOCKOUT_MESSAGE,
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  });

  it('confirms a valid OTP and marks the phone verified', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(codeHash);
    redis.getDel.mockResolvedValue(userId);

    const result = await service.confirmOtp(actor, rawCode);

    expect(result.message).toContain('verified');
    expect(userRepository.setPhoneVerified).toHaveBeenCalledWith(userId, true);
    expect(auditLogService.recordPhoneVerified).toHaveBeenCalledWith({
      actor,
      before: { isPhoneVerified: false },
      after: { isPhoneVerified: true },
    });
  });

  it('returns a safe 400 for invalid OTP without leaking details', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(null);

    await expect(service.confirmOtp(actor, '000000')).rejects.toThrow(
      new BadRequestException(PHONE_OTP_INVALID_MESSAGE),
    );
  });

  it('treats expired OTP as invalid when the code key is missing', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(codeHash);
    redis.getDel.mockResolvedValue(null);

    await expect(service.confirmOtp(actor, rawCode)).rejects.toThrow(
      new BadRequestException(PHONE_OTP_INVALID_MESSAGE),
    );
  });

  it('prevents confirming another user OTP for the authenticated account', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(codeHash);
    redis.getDel.mockResolvedValue(otherUserId);

    await expect(service.confirmOtp(actor, rawCode)).rejects.toThrow(
      new BadRequestException(PHONE_OTP_INVALID_MESSAGE),
    );

    expect(userRepository.setPhoneVerified).not.toHaveBeenCalled();
  });

  it('activates lockout after max failed attempts', async () => {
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

  it('prevents further confirmation attempts while lockout is active', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.exists.mockImplementation(async (key: string) =>
      key === phoneVerificationLockoutKey(userId) ? 1 : 0,
    );

    await expect(service.confirmOtp(actor, rawCode)).rejects.toThrow(
      new HttpException(
        PHONE_OTP_LOCKOUT_MESSAGE,
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  });

  it('invalidates OTP state after successful verification', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(codeHash);
    redis.getDel.mockResolvedValue(userId);

    await service.confirmOtp(actor, rawCode);

    expect(redis.del).toHaveBeenCalledWith([
      phoneVerificationUserKey(userId),
      phoneVerificationAttemptsKey(userId),
      phoneVerificationCooldownKey(userId),
    ]);
  });

  it('prevents OTP replay after successful verification', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValueOnce(codeHash);
    redis.getDel.mockResolvedValueOnce(userId);
    await service.confirmOtp(actor, rawCode);

    redis.get.mockResolvedValue(null);

    await expect(service.confirmOtp(actor, rawCode)).rejects.toThrow(
      new BadRequestException(PHONE_OTP_INVALID_MESSAGE),
    );
  });

  it('clears pending OTP state when the profile phone changes', async () => {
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

  it('records PHONE_VERIFIED audit without OTP or phone number', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(codeHash);
    redis.getDel.mockResolvedValue(userId);

    await service.confirmOtp(actor, rawCode);

    const auditPayload = auditLogService.recordPhoneVerified.mock.calls[0][0];
    expect(auditPayload.before).toEqual({ isPhoneVerified: false });
    expect(auditPayload.after).toEqual({ isPhoneVerified: true });
    expect(JSON.stringify(auditPayload)).not.toContain(rawCode);
    expect(JSON.stringify(auditPayload)).not.toContain(eligibleUser.phone);
    expect(auditLogService.recordPhoneVerified).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: expect.objectContaining({ id: userId }),
      }),
    );
  });

  it('uses the JWT actor id and never accepts a client userId', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    redis.get.mockResolvedValue(codeHash);
    redis.getDel.mockResolvedValue(userId);

    await service.confirmOtp(actor, rawCode);

    expect(userRepository.findById).toHaveBeenCalledWith(userId);
    expect(userRepository.setPhoneVerified).toHaveBeenCalledWith(userId, true);
  });

  it('fails safely when SMS delivery is unavailable', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);
    sendOtpSpy.mockRejectedValue(new SmsDeliveryUnavailableError());

    await expect(service.sendOtp(actor)).rejects.toThrow(
      ServiceUnavailableException,
    );

    expect(redis.del).toHaveBeenCalled();
  });

  it('resets attempt counter when issuing a new OTP', async () => {
    userRepository.findById.mockResolvedValue(eligibleUser);

    await service.sendOtp(actor);

    expect(redis.del).toHaveBeenCalledWith(
      phoneVerificationAttemptsKey(userId),
    );
  });
});

describe('ConfirmPhoneOtpDto (Phase 2.2.10.4)', () => {
  it('rejects invalid OTP formats', async () => {
    for (const code of ['12345', '1234567', '12a456', '12 456', 'abcdef']) {
      const dto = new ConfirmPhoneOtpDto();
      dto.code = code;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    }

    const valid = new ConfirmPhoneOtpDto();
    valid.code = '482910';
    expect(await validate(valid)).toHaveLength(0);
  });
});

describe('AuditAction — phone verification', () => {
  it('includes PHONE_VERIFIED', () => {
    expect(AuditAction.PHONE_VERIFIED).toBe('phone_verified');
  });
});
