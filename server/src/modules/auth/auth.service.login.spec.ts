jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';

import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { Role } from '../../common/enums/role.enum';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification/email-verification.service';
import { LoginAttemptService } from './login-attempt/login-attempt.service';
import { AuditLogService } from '../audit/audit-log.service';
import { PasswordResetService } from './password-reset/password-reset.service';

const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

describe('AuthService — local login policy (Phase 2.2.7.10)', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let loginAttemptService: {
    normalizeEmail: jest.Mock;
    assertLoginAllowed: jest.Mock;
    recordFailedAttempt: jest.Mock;
    clearLoginAttempts: jest.Mock;
  };

  const userId = '11111111-1111-1111-1111-111111111111';
  const password = 'Password123!';

  const verifiedLocalUser = {
    id: userId,
    email: 'user@example.com',
    passwordHash: 'hash',
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    isEmailVerified: true,
    isActive: true,
    isBlocked: false,
  } as User;

  beforeEach(async () => {
    mockedBcrypt.compare.mockResolvedValue(true as never);

    usersService = {
      findByEmailWithPassword: jest.fn(),
      recordLogin: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<UsersService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        {
          provide: JwtService,
          useValue: { sign: jest.fn().mockReturnValue('token') },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: string) => {
              const values: Record<string, string> = {
                'jwt.accessExpiresIn': '15m',
                'jwt.refreshExpiresIn': '7d',
              };

              return values[key] ?? defaultValue;
            }),
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': 'access-secret-access-secret-access-se',
                'jwt.refreshSecret': 'refresh-secret-refresh-secret-refre',
                'jwt.issuer': 'naijastylehub',
                'jwt.audience': 'naijastylehub-client',
              };

              return values[key];
            }),
          },
        },
        {
          provide: SessionsService,
          useValue: {
            claimSessionForRotation: jest.fn(),
            createSession: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: EmailVerificationService,
          useValue: {
            issueVerificationEmail: jest.fn(),
            verifyEmail: jest.fn(),
            resendVerificationEmail: jest.fn(),
          },
        },
        {
          provide: PasswordResetService,
          useValue: {
            requestPasswordReset: jest.fn(),
            consumeResetToken: jest.fn(),
          },
        },
        {
          provide: LoginAttemptService,
          useValue: {
            normalizeEmail: jest.fn((email: string) =>
              email.trim().toLowerCase(),
            ),
            assertLoginAllowed: jest.fn().mockResolvedValue(undefined),
            recordFailedAttempt: jest.fn().mockResolvedValue(undefined),
            clearLoginAttempts: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: AuditLogService,
          useValue: {
            recordAfterMutation: jest.fn(async (write) => write()),
            recordPasswordChanged: jest.fn(),
          },
        },
      ],
    }).compile();

    authService = module.get(AuthService);
    loginAttemptService = module.get(LoginAttemptService);
  });

  it('rejects unverified local accounts at login', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue({
      ...verifiedLocalUser,
      isEmailVerified: false,
    } as User);

    await expect(
      authService.validateCredentials(verifiedLocalUser.email!, password),
    ).rejects.toThrow(
      new UnauthorizedException('Please verify your email before signing in.'),
    );
  });

  it('allows verified local accounts to authenticate', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(verifiedLocalUser);

    await expect(
      authService.validateCredentials(verifiedLocalUser.email!, password),
    ).resolves.toMatchObject({ id: userId });
  });

  it('does not require email verification for OAuth accounts', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue({
      ...verifiedLocalUser,
      provider: AuthProvider.GOOGLE,
      passwordHash: null,
      isEmailVerified: false,
    } as User);

    await expect(
      authService.validateCredentials(verifiedLocalUser.email!, password),
    ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
  });

  it('records failed login attempts without revealing account existence', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(null);

    await expect(
      authService.login(verifiedLocalUser.email!, 'WrongPassword123!'),
    ).rejects.toThrow(UnauthorizedException);

    expect(loginAttemptService.recordFailedAttempt).toHaveBeenCalledWith(
      verifiedLocalUser.email,
    );
  });

  it('clears failed login attempts after a successful login', async () => {
    usersService.findByEmailWithPassword.mockResolvedValue(verifiedLocalUser);

    await authService.login(verifiedLocalUser.email!, password);

    expect(loginAttemptService.clearLoginAttempts).toHaveBeenCalledWith(
      verifiedLocalUser.email,
    );
  });
});
