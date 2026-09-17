import { BadRequestException, Injectable, Logger } from '@nestjs/common';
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
  emailVerificationTokenKey,
  emailVerificationUserKey,
  VERIFICATION_INVALID_MESSAGE,
  VERIFICATION_RESEND_MESSAGE,
} from './email-verification.constants';

@Injectable()
export class EmailVerificationService {
  private readonly logger = new Logger(EmailVerificationService.name);

  constructor(
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly emailService: EmailService,
  ) {}

  async issueVerificationEmail(user: User): Promise<void> {
    if (!user.email || user.isEmailVerified) {
      return;
    }

    if (user.provider !== AuthProvider.LOCAL) {
      return;
    }

    if (!user.isActive || user.isBlocked) {
      return;
    }

    const rawToken = generateVerificationToken();
    const tokenHash = hashVerificationToken(rawToken);
    const ttlSeconds = this.getVerificationTtlSeconds();

    await this.storeVerificationToken(user.id, tokenHash, ttlSeconds);
    await this.sendVerificationEmail(user, rawToken, ttlSeconds);
  }

  async verifyEmail(rawToken: string): Promise<void> {
    const tokenHash = hashVerificationToken(rawToken.trim());
    const userId = await this.consumeVerificationToken(tokenHash);

    if (!userId) {
      throw new BadRequestException(VERIFICATION_INVALID_MESSAGE);
    }

    const user = await this.usersService.findById(userId);

    if (!user) {
      throw new BadRequestException(VERIFICATION_INVALID_MESSAGE);
    }

    if (user.isBlocked || !user.isActive) {
      throw new BadRequestException(VERIFICATION_INVALID_MESSAGE);
    }

    if (user.isEmailVerified) {
      return;
    }

    await this.usersService.markEmailVerified(user.id);
  }

  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.usersService.findByEmail(normalizedEmail);

    if (
      user &&
      user.provider === AuthProvider.LOCAL &&
      !user.isEmailVerified &&
      user.isActive &&
      !user.isBlocked
    ) {
      await this.issueVerificationEmail(user);
    } else {
      hashVerificationToken('timing-protection-dummy-token');
    }

    return { message: VERIFICATION_RESEND_MESSAGE };
  }

  private async storeVerificationToken(
    userId: string,
    tokenHash: string,
    ttlSeconds: number,
  ): Promise<void> {
    const redis = this.redisService.getClient();
    const userKey = emailVerificationUserKey(userId);
    const existingTokenHash = await redis.get(userKey);

    if (existingTokenHash) {
      await redis.del(emailVerificationTokenKey(existingTokenHash));
    }

    await redis.set(emailVerificationTokenKey(tokenHash), userId, {
      EX: ttlSeconds,
    });
    await redis.set(userKey, tokenHash, { EX: ttlSeconds });
  }

  private async consumeVerificationToken(
    tokenHash: string,
  ): Promise<string | null> {
    const redis = this.redisService.getClient();
    const tokenKey = emailVerificationTokenKey(tokenHash);
    const userId = await redis.getDel(tokenKey);

    if (!userId) {
      return null;
    }

    await redis.del(emailVerificationUserKey(userId));

    return userId;
  }

  private async sendVerificationEmail(
    user: User,
    rawToken: string,
    ttlSeconds: number,
  ): Promise<void> {
    const frontendUrl = this.configService.get<string>(
      'email.frontendUrl',
      'http://localhost:3000',
    );
    const verificationUrl = `${frontendUrl.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(rawToken)}`;
    const expiresInHours = Math.max(1, Math.round(ttlSeconds / 3600));

    await this.emailService.sendVerificationEmail({
      to: user.email!,
      firstName: user.firstName,
      verificationUrl,
      expiresInHours,
    });

    this.logger.log(`Verification email issued for user ${user.id}`);
  }

  private getVerificationTtlSeconds(): number {
    return (
      this.configService.get<number>('email.verificationTtlSeconds') ?? 86_400
    );
  }
}
