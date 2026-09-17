import { HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { CacheKeys } from '../../../common/constants/cache-keys.constant';
import { RedisService } from '../../../infrastructure/redis/redis.service';
import { LOGIN_LOCKOUT_MESSAGE } from './login-attempt.constants';
import { LoginAttemptService } from './login-attempt.service';

describe('LoginAttemptService (Phase 2.2.7.10)', () => {
  let service: LoginAttemptService;
  let redis: {
    exists: jest.Mock;
    incr: jest.Mock;
    expire: jest.Mock;
    set: jest.Mock;
    del: jest.Mock;
  };

  const email = 'User@Example.com';
  const normalizedEmail = 'user@example.com';

  beforeEach(async () => {
    redis = {
      exists: jest.fn().mockResolvedValue(0),
      incr: jest.fn().mockResolvedValue(1),
      expire: jest.fn().mockResolvedValue(true),
      set: jest.fn().mockResolvedValue('OK'),
      del: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LoginAttemptService,
        {
          provide: RedisService,
          useValue: { getClient: () => redis },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              const values: Record<string, unknown> = {
                'auth.loginMaxAttempts': 5,
                'auth.loginLockoutSeconds': 900,
                'auth.loginAttemptWindowSeconds': 900,
              };

              return values[key] ?? defaultValue;
            }),
          },
        },
      ],
    }).compile();

    service = module.get(LoginAttemptService);
  });

  it('normalizes email before generating Redis keys', () => {
    expect(service.normalizeEmail('  User@Example.com  ')).toBe(
      normalizedEmail,
    );
  });

  it('rejects login when the email is temporarily locked out', async () => {
    redis.exists.mockResolvedValue(1);

    await expect(service.assertLoginAllowed(email)).rejects.toThrow(
      new HttpException(LOGIN_LOCKOUT_MESSAGE, HttpStatus.TOO_MANY_REQUESTS),
    );
  });

  it('increments failed attempts and sets TTL on the first failure', async () => {
    await service.recordFailedAttempt(email);

    expect(redis.incr).toHaveBeenCalledWith(
      CacheKeys.loginAttempts(normalizedEmail),
    );
    expect(redis.expire).toHaveBeenCalledWith(
      CacheKeys.loginAttempts(normalizedEmail),
      900,
    );
  });

  it('creates a temporary lockout after the configured threshold', async () => {
    redis.incr.mockResolvedValue(5);

    await service.recordFailedAttempt(email);

    expect(redis.set).toHaveBeenCalledWith(
      CacheKeys.loginLockout(normalizedEmail),
      '1',
      { EX: 900 },
    );
    expect(redis.del).toHaveBeenCalledWith(
      CacheKeys.loginAttempts(normalizedEmail),
    );
  });

  it('clears failed attempts and lockout after a successful login', async () => {
    await service.clearLoginAttempts(email);

    expect(redis.del).toHaveBeenCalledWith([
      CacheKeys.loginAttempts(normalizedEmail),
      CacheKeys.loginLockout(normalizedEmail),
    ]);
  });

  it('does not store passwords in Redis keys or values', async () => {
    const password = 'SecretPassword123!';

    await service.recordFailedAttempt(`${email}:${password}`);

    const redisCalls = JSON.stringify([
      ...redis.incr.mock.calls,
      ...redis.set.mock.calls,
    ]);

    expect(redisCalls).not.toContain(password);
    expect(redis.incr).toHaveBeenCalledWith(
      expect.stringMatching(/^auth:login-attempts:/),
    );
  });

  it('allows login when Redis is unavailable during lockout checks', async () => {
    redis.exists.mockRejectedValue(new Error('Redis unavailable'));

    await expect(service.assertLoginAllowed(email)).resolves.toBeUndefined();
  });
});
