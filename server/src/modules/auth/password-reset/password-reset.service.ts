import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { RedisService } from '../../../infrastructure/redis/redis.service';
import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { EmailService } from '../../notifications/email.service';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/users.service';
import {
  generateVerificationToken,
  hashVerificationToken,
} from '../utils/verification-token.util';
import {
  FORGOT_PASSWORD_MESSAGE,
  passwordResetTokenKey,
  passwordResetUserKey,
} from './password-reset.constants';

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly emailService: EmailService,
  ) {}

  async requestPasswordReset(email: string): Promise<{ message: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(normalizedEmail);

    if (
      user &&
      user.provider === AuthProvider.LOCAL &&
      user.passwordHash &&
      user.isActive &&
      !user.isBlocked
    ) {
      await this.issuePasswordResetEmail(user);
    } else {
      hashVerificationToken('timing-protection-dummy-token');
    }

    return { message: FORGOT_PASSWORD_MESSAGE };
  }

  async consumeResetToken(rawToken: string): Promise<string | null> {
    const tokenHash = hashVerificationToken(rawToken.trim());
    const redis = this.redisService.getClient();
    const tokenKey = passwordResetTokenKey(tokenHash);
    const userId = await redis.getDel(tokenKey);

    if (!userId) {
      return null;
    }

    await redis.del(passwordResetUserKey(userId));

    return userId;
  }

  private async issuePasswordResetEmail(user: User): Promise<void> {
    const rawToken = generateVerificationToken();
    const tokenHash = hashVerificationToken(rawToken);
    const ttlSeconds = this.getResetTtlSeconds();

    await this.storeResetToken(user.id, tokenHash, ttlSeconds);
    await this.sendPasswordResetEmail(user, rawToken, ttlSeconds);
  }

  private async storeResetToken(
    userId: string,
    tokenHash: string,
    ttlSeconds: number,
  ): Promise<void> {
    const redis = this.redisService.getClient();
    const userKey = passwordResetUserKey(userId);
    const existingTokenHash = await redis.get(userKey);

    if (existingTokenHash) {
      await redis.del(passwordResetTokenKey(existingTokenHash));
    }

    await redis.set(passwordResetTokenKey(tokenHash), userId, {
      EX: ttlSeconds,
    });
    await redis.set(userKey, tokenHash, { EX: ttlSeconds });
  }

  private async sendPasswordResetEmail(
    user: User,
    rawToken: string,
    ttlSeconds: number,
  ): Promise<void> {
    const frontendUrl = this.configService.get<string>(
      'email.frontendUrl',
      'http://localhost:3000',
    );
    const resetUrl = `${frontendUrl.replace(/\/$/, '')}/reset-password?token=${encodeURIComponent(rawToken)}`;
    const expiresInHours = Math.max(1, Math.round(ttlSeconds / 3600));

    await this.emailService.sendPasswordResetEmail({
      to: user.email!,
      firstName: user.firstName,
      resetUrl,
      expiresInHours,
    });

    this.logger.log(`Password reset email issued for user ${user.id}`);
  }

  private getResetTtlSeconds(): number {
    return (
      this.configService.get<number>('email.passwordResetTtlSeconds') ?? 3600
    );
  }
}
