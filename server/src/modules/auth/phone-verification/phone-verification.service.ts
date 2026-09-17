import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RedisService } from '../../../infrastructure/redis/redis.service';
import type { AuthenticatedUser } from '../../../common/interfaces/authenticated-user.interface';
import { AuditLogService } from '../../audit/audit-log.service';
import {
  SmsDeliveryUnavailableError,
  SmsService,
} from '../../notifications/sms.service';
import { UserRepository } from '../../users/repositories/user.repository';
import { User } from '../../users/entities/user.entity';
import {
  generateOtpCode,
  hashVerificationToken,
} from '../utils/verification-token.util';
import {
  PHONE_OTP_ACCOUNT_UNAVAILABLE_MESSAGE,
  PHONE_OTP_ALREADY_VERIFIED_MESSAGE,
  PHONE_OTP_COOLDOWN_MESSAGE,
  PHONE_OTP_CONFIRM_SUCCESS_MESSAGE,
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

@Injectable()
export class PhoneVerificationService {
  private readonly logger = new Logger(PhoneVerificationService.name);

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
    private readonly userRepository: UserRepository,
    private readonly smsService: SmsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async sendOtp(actor: AuthenticatedUser): Promise<{ message: string }> {
    const user = await this.resolveEligibleUser(actor.id);

    await this.assertNotLockedOut(user.id);
    await this.assertResendCooldownClear(user.id);

    const rawCode = generateOtpCode(this.getOtpLength());
    const codeHash = hashVerificationToken(rawCode);
    const ttlSeconds = this.getOtpTtlSeconds();

    await this.storeOtp(user.id, codeHash, ttlSeconds);
    await this.setResendCooldown(user.id);

    try {
      await this.deliverOtp(user, rawCode, ttlSeconds);
    } catch (error) {
      await this.invalidateOtpState(user.id);

      if (error instanceof SmsDeliveryUnavailableError) {
        throw new ServiceUnavailableException(
          'Phone verification is temporarily unavailable',
        );
      }

      throw error;
    }

    this.logger.log(`Phone OTP issued for user ${user.id}`);

    return { message: PHONE_OTP_SEND_MESSAGE };
  }

  async resendOtp(actor: AuthenticatedUser): Promise<{ message: string }> {
    return this.sendOtp(actor);
  }

  async confirmOtp(
    actor: AuthenticatedUser,
    code: string,
  ): Promise<{ message: string }> {
    const user = await this.resolveActiveUser(actor.id);

    await this.assertNotLockedOut(user.id);

    const submittedHash = hashVerificationToken(code.trim());
    const redis = this.redisService.getClient();
    const storedHash = await redis.get(phoneVerificationUserKey(user.id));

    if (!storedHash || storedHash !== submittedHash) {
      await this.recordFailedAttempt(user.id);

      throw new BadRequestException(PHONE_OTP_INVALID_MESSAGE);
    }

    const codeKey = phoneVerificationCodeKey(submittedHash);
    const ownerId = await redis.getDel(codeKey);

    if (!ownerId || ownerId !== actor.id) {
      await this.recordFailedAttempt(user.id);

      throw new BadRequestException(PHONE_OTP_INVALID_MESSAGE);
    }

    if (user.isPhoneVerified) {
      await this.invalidateOtpState(user.id);

      return { message: PHONE_OTP_CONFIRM_SUCCESS_MESSAGE };
    }

    await this.userRepository.setPhoneVerified(user.id, true);
    await this.clearVerificationState(user.id);

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordPhoneVerified({
        actor,
        before: { isPhoneVerified: false },
        after: { isPhoneVerified: true },
      }),
    );

    return { message: PHONE_OTP_CONFIRM_SUCCESS_MESSAGE };
  }

  /** Clears pending OTP state when the profile phone changes. */
  async invalidateOtpState(userId: string): Promise<void> {
    const redis = this.redisService.getClient();
    const storedHash = await redis.get(phoneVerificationUserKey(userId));

    const keysToDelete = [
      phoneVerificationUserKey(userId),
      phoneVerificationAttemptsKey(userId),
      phoneVerificationCooldownKey(userId),
    ];

    if (storedHash) {
      keysToDelete.push(phoneVerificationCodeKey(storedHash));
    }

    await redis.del(keysToDelete);
  }

  private async resolveEligibleUser(userId: string): Promise<User> {
    const user = await this.resolveActiveUser(userId);

    if (!user.phone) {
      throw new BadRequestException(PHONE_OTP_NO_PHONE_MESSAGE);
    }

    if (user.isPhoneVerified) {
      throw new BadRequestException(PHONE_OTP_ALREADY_VERIFIED_MESSAGE);
    }

    return user;
  }

  private async resolveActiveUser(userId: string): Promise<User> {
    const user = await this.userRepository.findById(userId);

    if (!user || !user.isActive || user.isBlocked) {
      throw new BadRequestException(PHONE_OTP_ACCOUNT_UNAVAILABLE_MESSAGE);
    }

    return user;
  }

  private async assertNotLockedOut(userId: string): Promise<void> {
    const redis = this.redisService.getClient();
    const locked = await redis.exists(phoneVerificationLockoutKey(userId));

    if (locked) {
      throw new HttpException(
        PHONE_OTP_LOCKOUT_MESSAGE,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async assertResendCooldownClear(userId: string): Promise<void> {
    const redis = this.redisService.getClient();
    const coolingDown = await redis.exists(
      phoneVerificationCooldownKey(userId),
    );

    if (coolingDown) {
      throw new HttpException(
        PHONE_OTP_COOLDOWN_MESSAGE,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private async storeOtp(
    userId: string,
    codeHash: string,
    ttlSeconds: number,
  ): Promise<void> {
    const redis = this.redisService.getClient();
    const userKey = phoneVerificationUserKey(userId);
    const existingHash = await redis.get(userKey);

    if (existingHash) {
      await redis.del(phoneVerificationCodeKey(existingHash));
    }

    await redis.set(phoneVerificationCodeKey(codeHash), userId, {
      EX: ttlSeconds,
    });
    await redis.set(userKey, codeHash, { EX: ttlSeconds });
    await redis.del(phoneVerificationAttemptsKey(userId));
  }

  private async setResendCooldown(userId: string): Promise<void> {
    const redis = this.redisService.getClient();

    await redis.set(phoneVerificationCooldownKey(userId), '1', {
      EX: this.getResendCooldownSeconds(),
    });
  }

  private async deliverOtp(
    user: User,
    rawCode: string,
    ttlSeconds: number,
  ): Promise<void> {
    const expiresInMinutes = Math.max(1, Math.round(ttlSeconds / 60));

    await this.smsService.sendOtp({
      userId: user.id,
      toPhone: user.phone!,
      code: rawCode,
      expiresInMinutes,
    });
  }

  private async recordFailedAttempt(userId: string): Promise<void> {
    const redis = this.redisService.getClient();
    const attemptsKey = phoneVerificationAttemptsKey(userId);
    const count = await redis.incr(attemptsKey);

    if (count === 1) {
      await redis.expire(attemptsKey, this.getOtpTtlSeconds());
    }

    if (count >= this.getMaxAttempts()) {
      await this.activateLockout(userId);
    }
  }

  private async activateLockout(userId: string): Promise<void> {
    const redis = this.redisService.getClient();
    const storedHash = await redis.get(phoneVerificationUserKey(userId));

    const keysToDelete = [
      phoneVerificationUserKey(userId),
      phoneVerificationAttemptsKey(userId),
    ];

    if (storedHash) {
      keysToDelete.push(phoneVerificationCodeKey(storedHash));
    }

    await redis.del(keysToDelete);
    await redis.set(phoneVerificationLockoutKey(userId), '1', {
      EX: this.getLockoutSeconds(),
    });
  }

  private async clearVerificationState(userId: string): Promise<void> {
    const redis = this.redisService.getClient();

    await redis.del([
      phoneVerificationUserKey(userId),
      phoneVerificationAttemptsKey(userId),
      phoneVerificationCooldownKey(userId),
    ]);
  }

  private getOtpTtlSeconds(): number {
    return this.configService.get<number>('phone.otpTtlSeconds') ?? 600;
  }

  private getMaxAttempts(): number {
    return this.configService.get<number>('phone.otpMaxAttempts') ?? 5;
  }

  private getLockoutSeconds(): number {
    return this.configService.get<number>('phone.otpLockoutSeconds') ?? 900;
  }

  private getResendCooldownSeconds(): number {
    return (
      this.configService.get<number>('phone.otpResendCooldownSeconds') ?? 60
    );
  }

  private getOtpLength(): number {
    return this.configService.get<number>('phone.otpLength') ?? 6;
  }
}
