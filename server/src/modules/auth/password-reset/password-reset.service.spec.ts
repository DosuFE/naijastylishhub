import { ConfigService } from '@nestjs/config';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { EmailService } from '../../notifications/email.service';
import { EmailPreviewStore } from '../../notifications/email-preview.store';
import { ResendEmailProvider } from '../../notifications/resend-email.provider';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/users.service';
import { hashVerificationToken } from '../utils/verification-token.util';
import {
  FORGOT_PASSWORD_MESSAGE,
  passwordResetTokenKey,
  passwordResetUserKey,
} from './password-reset.constants';
import { PasswordResetService } from './password-reset.service';

describe('PasswordResetService (Phase 2.2.7.8)', () => {
  let service: PasswordResetService;
  let module: TestingModule;
  let usersService: jest.Mocked<UsersService>;
  let sendPasswordResetEmailSpy: jest.SpyInstance;
  let logSpy: jest.SpyInstance;
  let redis: {
    get: jest.Mock;
    getDel: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
  };

  const userId = '11111111-1111-1111-1111-111111111111';
  const rawToken = 'secure-password-reset-token-value-1234567890';
  const tokenHash = hashVerificationToken(rawToken);

  const localUser = {
    id: userId,
    firstName: 'Chidinma',
    email: 'chidinma@example.com',
    passwordHash: 'existing-hash',
    provider: AuthProvider.LOCAL,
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
      findByEmail: jest.fn(),
    } as unknown as jest.Mocked<UsersService>;

    const testingModule: TestingModule = await Test.createTestingModule({
      providers: [
        PasswordResetService,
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
                'email.passwordResetTtlSeconds': 3600,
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
    service = module.get(PasswordResetService);
    sendPasswordResetEmailSpy = jest
      .spyOn(module.get(EmailService), 'sendPasswordResetEmail')
      .mockResolvedValue(undefined);
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  });

  afterEach(() => {
    sendPasswordResetEmailSpy.mockRestore();
    logSpy.mockRestore();
  });

  it('returns the same generic message for existing and unknown emails', async () => {
    usersService.findByEmail.mockResolvedValueOnce(localUser);
    const existing = await service.requestPasswordReset(localUser.email!);

    usersService.findByEmail.mockResolvedValueOnce(null);
    const missing = await service.requestPasswordReset('missing@example.com');

    expect(existing.message).toBe(FORGOT_PASSWORD_MESSAGE);
    expect(missing.message).toBe(FORGOT_PASSWORD_MESSAGE);
  });

  it('normalizes email before lookup', async () => {
    usersService.findByEmail.mockResolvedValue(localUser);

    await service.requestPasswordReset('  Chidinma@Example.com  ');

    expect(usersService.findByEmail).toHaveBeenCalledWith(
      'chidinma@example.com',
    );
  });

  it('stores only the token hash in Redis with configured TTL', async () => {
    usersService.findByEmail.mockResolvedValue(localUser);

    await service.requestPasswordReset(localUser.email!);

    expect(redis.set).toHaveBeenCalledWith(
      expect.stringMatching(/^auth:password-reset:token:[a-f0-9]{64}$/),
      userId,
      { EX: 3600 },
    );
    expect(redis.set).toHaveBeenCalledWith(
      passwordResetUserKey(userId),
      expect.stringMatching(/^[a-f0-9]{64}$/),
      { EX: 3600 },
    );
    expect(JSON.stringify(redis.set.mock.calls)).not.toContain(rawToken);
  });

  it('does not persist the raw token in Redis or logs', async () => {
    usersService.findByEmail.mockResolvedValue(localUser);

    await service.requestPasswordReset(localUser.email!);

    const emailArgs = sendPasswordResetEmailSpy.mock.calls[0][0];
    expect(emailArgs.resetUrl).toContain('/reset-password?token=');

    const loggedOutput = logSpy.mock.calls.flat().join(' ');
    expect(loggedOutput).not.toContain(emailArgs.resetUrl.split('token=')[1]);
    expect(JSON.stringify(redis.set.mock.calls)).not.toContain(
      decodeURIComponent(emailArgs.resetUrl.split('token=')[1] ?? ''),
    );
  });

  it('invalidates the previous token when a new reset is requested', async () => {
    const previousHash = 'aa'.repeat(32);
    usersService.findByEmail.mockResolvedValue(localUser);
    redis.get.mockResolvedValueOnce(previousHash);

    await service.requestPasswordReset(localUser.email!);

    expect(redis.del).toHaveBeenCalledWith(passwordResetTokenKey(previousHash));
  });

  it('does not send reset emails for blocked users but keeps response generic', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...localUser,
      isBlocked: true,
    } as User);

    const result = await service.requestPasswordReset(localUser.email!);

    expect(result.message).toBe(FORGOT_PASSWORD_MESSAGE);
    expect(sendPasswordResetEmailSpy).not.toHaveBeenCalled();
    expect(redis.set).not.toHaveBeenCalled();
  });

  it('does not send reset emails for inactive users but keeps response generic', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...localUser,
      isActive: false,
    } as User);

    const result = await service.requestPasswordReset(localUser.email!);

    expect(result.message).toBe(FORGOT_PASSWORD_MESSAGE);
    expect(sendPasswordResetEmailSpy).not.toHaveBeenCalled();
  });

  it('does not send reset emails for OAuth-only accounts but keeps response generic', async () => {
    usersService.findByEmail.mockResolvedValue({
      ...localUser,
      provider: AuthProvider.GOOGLE,
      passwordHash: null,
    } as User);

    const result = await service.requestPasswordReset(localUser.email!);

    expect(result.message).toBe(FORGOT_PASSWORD_MESSAGE);
    expect(sendPasswordResetEmailSpy).not.toHaveBeenCalled();
  });

  it('consumes a valid token and deletes Redis keys', async () => {
    redis.getDel.mockResolvedValueOnce(userId);

    const resolvedUserId = await service.consumeResetToken(rawToken);

    expect(resolvedUserId).toBe(userId);
    expect(redis.getDel).toHaveBeenCalledWith(passwordResetTokenKey(tokenHash));
    expect(redis.del).toHaveBeenCalledWith(passwordResetUserKey(userId));
  });

  it('returns null for invalid or expired tokens', async () => {
    redis.getDel.mockResolvedValue(null);

    await expect(
      service.consumeResetToken('invalid-token'),
    ).resolves.toBeNull();
  });

  it('rejects token reuse after consumption', async () => {
    redis.getDel.mockResolvedValueOnce(userId);

    await service.consumeResetToken(rawToken);

    redis.getDel.mockResolvedValue(null);

    await expect(service.consumeResetToken(rawToken)).resolves.toBeNull();
  });

  it('updates the in-memory preview when resend invalidates the previous token', async () => {
    sendPasswordResetEmailSpy.mockRestore();

    const emailPreviewStore = module.get(EmailPreviewStore);
    emailPreviewStore.clear();

    usersService.findByEmail.mockResolvedValue(localUser);
    redis.get.mockResolvedValueOnce('aa'.repeat(32));

    await service.requestPasswordReset(localUser.email!);

    const preview = emailPreviewStore.getPasswordResetPreview(localUser.email!);
    expect(preview?.resetUrl).toContain('/reset-password?token=');
    expect(redis.del).toHaveBeenCalled();
  });
});
