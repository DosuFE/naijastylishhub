import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { CacheKeys } from '../../../common/constants/cache-keys.constant';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { LOGIN_LOCKOUT_MESSAGE } from './login-attempt.constants';

@Injectable()
export class LoginAttemptService {
  private readonly logger = new Logger(LoginAttemptService.name);

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {}

  normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  async assertLoginAllowed(email: string): Promise<void> {
    const normalizedEmail = this.normalizeEmail(email);

    try {
      const redis = this.redisService.getClient();
      const locked = await redis.exists(
        CacheKeys.loginLockout(normalizedEmail),
      );

      if (locked) {
        throw new HttpException(
          LOGIN_LOCKOUT_MESSAGE,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      this.logger.warn(
        `Login lockout check skipped for ${normalizedEmail} due to Redis error`,
      );
    }
  }

  async recordFailedAttempt(email: string): Promise<void> {
    const normalizedEmail = this.normalizeEmail(email);
    const maxAttempts = this.getMaxAttempts();
    const windowSeconds = this.getAttemptWindowSeconds();
    const lockoutSeconds = this.getLockoutSeconds();

    try {
      const redis = this.redisService.getClient();
      const attemptsKey = CacheKeys.loginAttempts(normalizedEmail);
      const count = await redis.incr(attemptsKey);

      if (count === 1) {
        await redis.expire(attemptsKey, windowSeconds);
      }

      if (count >= maxAttempts) {
        await redis.set(CacheKeys.loginLockout(normalizedEmail), '1', {
          EX: lockoutSeconds,
        });
        await redis.del(attemptsKey);
      }
    } catch {
      this.logger.warn(
        `Failed to record login attempt for ${normalizedEmail} due to Redis error`,
      );
    }
  }

  async clearLoginAttempts(email: string): Promise<void> {
    const normalizedEmail = this.normalizeEmail(email);

    try {
      const redis = this.redisService.getClient();

      await redis.del([
        CacheKeys.loginAttempts(normalizedEmail),
        CacheKeys.loginLockout(normalizedEmail),
      ]);
    } catch {
      this.logger.warn(
        `Failed to clear login attempts for ${normalizedEmail} due to Redis error`,
      );
    }
  }

  private getMaxAttempts(): number {
    return this.configService.get<number>('auth.loginMaxAttempts') ?? 5;
  }

  private getLockoutSeconds(): number {
    return this.configService.get<number>('auth.loginLockoutSeconds') ?? 900;
  }

  private getAttemptWindowSeconds(): number {
    return (
      this.configService.get<number>('auth.loginAttemptWindowSeconds') ?? 900
    );
  }
}
