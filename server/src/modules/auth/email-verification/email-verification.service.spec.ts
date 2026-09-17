import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { EmailService } from '../../notifications/email.service';
import { EmailPreviewStore } from '../../notifications/email-preview.store';
import { ResendEmailProvider } from '../../notifications/resend-email.provider';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/users.service';
import {
  emailVerificationTokenKey,
  emailVerificationUserKey,
  VERIFICATION_INVALID_MESSAGE,
  VERIFICATION_RESEND_MESSAGE,
} from './email-verification.constants';
import { EmailVerificationService } from './email-verification.service';
import { hashVerificationToken } from '../utils/verification-token.util';

describe('EmailVerificationService (Phase 2.2.7.7)', () => {
  let service: EmailVerificationService;
  let module: TestingModule;
  let usersService: jest.Mocked<UsersService>;
  let sendVerificationEmailSpy: jest.SpyInstance;
  let redis: {
    get: jest.Mock;
    getDel: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
  };

  const userId = '11111111-1111-1111-1111-111111111111';
  const rawToken = 'secure-verification-token-value-1234567890';
  const tokenHash = hashVerificationToken(rawToken);

  const localUser = {
    id: userId,
    firstName: 'Chidinma',
    email: 'chidinma@example.com',
    provider: AuthProvider.LOCAL,
    isEmailVerified: false,
    isActive: true,
    isBlocked: false,
  } as User;

  beforeEach(async () => {
    redis = {
      get: jest.fn(),
      getDel: jest.fn(),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };

    usersService = {
      findById: jest.fn(),
      findByEmail: jest.fn(),
      markEmailVerified: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<UsersService>;

    const testingModule: TestingModule = await Test.createTestingModule({
      providers: [
        EmailVerificationService,
        EmailPreviewStore,
        {
          provide: RedisService,
          useValue: { getClient: () => redis },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              const values: Record<string, unknown> = {
                'app.environment': 'test',
                'email.verificationTtlSeconds': 86_400,
                'email.frontendUrl': 'http://localhost:3000',
                'email.emailProvider': 'preview',
              };

              return values[key] ?? defaultValue;
            }),
          },
        },
        { provide: UsersService, useValue: usersService },
        {
          provide: ResendEmailProvider,
          useValue: { sendTransactionalEmail: jest.fn() },
        },
        EmailService,
      ],
    }).compile();

    module = testingModule;
    service = module.get(EmailVerificationService);
    sendVerificationEmailSpy = jest
      .spyOn(module.get(EmailService), 'sendVerificationEmail')
      .mockResolvedValue(undefined);
  });

  afterEach(() => {
    sendVerificationEmailSpy.mockRestore();
  });

  it('stores only the token hash in Redis when issuing a verification email', async () => {
    await service.issueVerificationEmail(localUser);

    expect(redis.set).toHaveBeenCalledWith(
      expect.stringMatching(/^auth:email-verify:token:[a-f0-9]{64}$/),
      userId,
      { EX: 86_400 },
    );
    expect(redis.set).toHaveBeenCalledWith(
      emailVerificationUserKey(userId),
      expect.stringMatching(/^[a-f0-9]{64}$/),
      { EX: 86_400 },
    );
    expect(sendVerificationEmailSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        to: localUser.email,
        firstName: localUser.firstName,
      }),
    );

    const emailArgs = sendVerificationEmailSpy.mock.calls[0][0];
    expect(emailArgs.verificationUrl).toContain('/verify-email?token=');
    expect(JSON.stringify(emailArgs)).not.toContain('auth:email-verify:token:');
  });

  it('verifies a valid token and marks the email as verified', async () => {
    redis.getDel.mockResolvedValueOnce(userId);
    usersService.findById.mockResolvedValue(localUser);

    await service.verifyEmail(rawToken);

    expect(usersService.markEmailVerified).toHaveBeenCalledWith(userId);
    expect(redis.getDel).toHaveBeenCalledWith(
      emailVerificationTokenKey(tokenHash),
    );
    expect(redis.del).toHaveBeenCalledWith(emailVerificationUserKey(userId));
  });

  it('rejects invalid tokens without revealing account details', async () => {
    redis.getDel.mockResolvedValue(null);

    await expect(service.verifyEmail('invalid-token')).rejects.toThrow(
      new BadRequestException(VERIFICATION_INVALID_MESSAGE),
    );

    expect(usersService.markEmailVerified).not.toHaveBeenCalled();
  });

  it('rejects reused verification tokens', async () => {
    redis.getDel.mockResolvedValueOnce(userId);
    usersService.findById.mockResolvedValue(localUser);

    await service.verifyEmail(rawToken);

    redis.getDel.mockResolvedValue(null);

    await expect(service.verifyEmail(rawToken)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('invalidates the previous token when issuing a new verification email', async () => {
    const previousHash = 'aa'.repeat(32);
    redis.get.mockResolvedValueOnce(previousHash);

    await service.issueVerificationEmail(localUser);

    expect(redis.del).toHaveBeenCalledWith(
      emailVerificationTokenKey(previousHash),
    );
  });

  it('returns the same resend message for existing and missing emails', async () => {
    usersService.findByEmail.mockResolvedValueOnce(localUser);
    const existing = await service.resendVerificationEmail(localUser.email!);

    usersService.findByEmail.mockResolvedValueOnce(null);
    const missing = await service.resendVerificationEmail(
      'missing@example.com',
    );

    expect(existing.message).toBe(VERIFICATION_RESEND_MESSAGE);
    expect(missing.message).toBe(VERIFICATION_RESEND_MESSAGE);
  });

  it('does not send verification emails for already verified users', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...localUser,
      isEmailVerified: true,
    } as User);

    await service.resendVerificationEmail(localUser.email!);

    expect(sendVerificationEmailSpy).not.toHaveBeenCalled();
  });

  it('does not send verification emails for blocked users', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...localUser,
      isBlocked: true,
    } as User);

    await service.resendVerificationEmail(localUser.email!);

    expect(sendVerificationEmailSpy).not.toHaveBeenCalled();
  });

  it('does not send verification emails for OAuth-only accounts', async () => {
    await service.issueVerificationEmail({
      ...localUser,
      provider: AuthProvider.GOOGLE,
      isEmailVerified: false,
    } as User);

    expect(sendVerificationEmailSpy).not.toHaveBeenCalled();
    expect(redis.set).not.toHaveBeenCalled();
  });

  it('rejects verification for blocked accounts', async () => {
    redis.getDel.mockResolvedValueOnce(userId);
    usersService.findById.mockResolvedValue({
      ...localUser,
      isBlocked: true,
    } as User);

    await expect(service.verifyEmail(rawToken)).rejects.toThrow(
      new BadRequestException(VERIFICATION_INVALID_MESSAGE),
    );

    expect(usersService.markEmailVerified).not.toHaveBeenCalled();
  });

  it('stores only hashed tokens in Redis with the configured TTL', async () => {
    await service.issueVerificationEmail(localUser);

    expect(redis.set).toHaveBeenCalledWith(
      expect.stringMatching(/^auth:email-verify:token:[a-f0-9]{64}$/),
      userId,
      { EX: 86_400 },
    );
    expect(JSON.stringify(redis.set.mock.calls)).not.toContain(rawToken);
  });

  it('updates the in-memory preview when resend invalidates the previous token', async () => {
    sendVerificationEmailSpy.mockRestore();

    const emailPreviewStore = module.get(EmailPreviewStore);
    emailPreviewStore.clear();

    usersService.findByEmail.mockResolvedValue(localUser);
    redis.get.mockResolvedValueOnce('aa'.repeat(32));

    await service.resendVerificationEmail(localUser.email!);

    const preview = emailPreviewStore.getVerificationPreview(localUser.email!);
    expect(preview?.verificationUrl).toContain('/verify-email?token=');
    expect(redis.del).toHaveBeenCalled();
  });
});
