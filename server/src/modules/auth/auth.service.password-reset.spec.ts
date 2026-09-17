jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

import { BadRequestException, UnauthorizedException } from '@nestjs/common';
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
import { PasswordResetService } from './password-reset/password-reset.service';
import { LoginAttemptService } from './login-attempt/login-attempt.service';
import { AuditLogService } from '../audit/audit-log.service';
import { PASSWORD_RESET_INVALID_MESSAGE } from './password-reset/password-reset.constants';
import { RefreshTokenPayload } from './types/jwt-payload.type';

const emailVerificationServiceMock = {
  issueVerificationEmail: jest.fn().mockResolvedValue(undefined),
  verifyEmail: jest.fn(),
  resendVerificationEmail: jest.fn(),
};

const passwordResetServiceMock = {
  requestPasswordReset: jest.fn(),
  consumeResetToken: jest.fn(),
};

const loginAttemptServiceMock = {
  normalizeEmail: jest.fn((email: string) => email.trim().toLowerCase()),
  assertLoginAllowed: jest.fn().mockResolvedValue(undefined),
  recordFailedAttempt: jest.fn().mockResolvedValue(undefined),
  clearLoginAttempts: jest.fn().mockResolvedValue(undefined),
};

const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

describe('AuthService — password reset (Phase 2.2.7.8)', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let sessionsService: jest.Mocked<SessionsService>;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '99999999-9999-9999-9999-999999999999';
  const rawToken = 'secure-password-reset-token-value-1234567890';
  const oldPassword = 'OldPassword123!';
  const newPassword = 'NewPassword456!';

  const localUser = {
    id: userId,
    email: 'test@example.com',
    passwordHash: 'old-hash',
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    isEmailVerified: true,
    isActive: true,
    isBlocked: false,
    tokensInvalidBefore: null,
  } as User;

  const refreshPayload: RefreshTokenPayload = {
    sub: userId,
    email: localUser.email,
    role: Role.CUSTOMER,
    type: 'refresh',
    jti: '22222222-2222-2222-2222-222222222222',
    iat: Math.floor(Date.now() / 1000) - 60,
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  beforeEach(async () => {
    mockedBcrypt.compare.mockImplementation(async (plain, hash) => {
      if (plain === oldPassword && hash === 'old-hash') {
        return true;
      }

      if (plain === newPassword && hash === 'new-hash') {
        return true;
      }

      return false;
    });
    mockedBcrypt.hash.mockResolvedValue('new-hash' as never);

    usersService = {
      findById: jest.fn(),
      findByIdWithPassword: jest.fn(),
      findByEmailWithPassword: jest.fn(),
      updatePassword: jest.fn().mockResolvedValue(undefined),
      invalidateTokensBefore: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<UsersService>;

    sessionsService = {
      revokeAllSessions: jest.fn().mockResolvedValue(2),
      getSession: jest.fn(),
      claimSessionForRotation: jest.fn(),
      touchSession: jest.fn(),
      revokeSession: jest.fn(),
      createSession: jest.fn(),
    } as unknown as jest.Mocked<SessionsService>;

    jwtService = {
      verify: jest.fn(),
      sign: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    configService = {
      get: jest.fn((key: string, defaultValue?: string) => {
        const values: Record<string, string> = {
          'jwt.accessSecret': 'access-secret-access-secret-access-se',
          'jwt.refreshSecret': 'refresh-secret-refresh-secret-refre',
          'jwt.accessExpiresIn': '15m',
          'jwt.refreshExpiresIn': '7d',
        };

        return values[key] ?? defaultValue;
      }),
      getOrThrow: jest.fn((key: string) => {
        const values: Record<string, string> = {
          'jwt.accessSecret': 'access-secret-access-secret-access-se',
          'jwt.refreshSecret': 'refresh-secret-refresh-secret-refre',
        };

        return values[key];
      }),
    } as unknown as jest.Mocked<ConfigService>;

    passwordResetServiceMock.requestPasswordReset.mockResolvedValue({
      message:
        'If an account exists with this email, a password reset link has been sent.',
    });
    passwordResetServiceMock.consumeResetToken.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
        { provide: SessionsService, useValue: sessionsService },
        {
          provide: EmailVerificationService,
          useValue: emailVerificationServiceMock,
        },
        {
          provide: PasswordResetService,
          useValue: passwordResetServiceMock,
        },
        {
          provide: LoginAttemptService,
          useValue: loginAttemptServiceMock,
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
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('delegates forgot-password to PasswordResetService', async () => {
    const result = await authService.forgotPassword('user@example.com');

    expect(passwordResetServiceMock.requestPasswordReset).toHaveBeenCalledWith(
      'user@example.com',
    );
    expect(result.message).toContain('If an account exists');
  });

  it('resets the password, revokes sessions, and does not issue tokens', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue(localUser);

    await expect(
      authService.resetPassword(rawToken, newPassword),
    ).resolves.toBeUndefined();

    expect(mockedBcrypt.hash).toHaveBeenCalledWith(newPassword, 12);
    expect(usersService.updatePassword).toHaveBeenCalledWith(
      userId,
      'new-hash',
    );
    expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(userId);
    expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
      userId,
      expect.any(Date),
    );
    expect(jwtService.sign).not.toHaveBeenCalled();
  });

  it('allows sign-in with the new password after reset', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue(localUser);
    usersService.findByEmailWithPassword.mockResolvedValue({
      ...localUser,
      passwordHash: 'new-hash',
    } as User);

    await authService.resetPassword(rawToken, newPassword);

    await expect(
      authService.validateCredentials(localUser.email!, newPassword),
    ).resolves.toMatchObject({ id: userId });
  });

  it('rejects sign-in with the old password after reset', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue(localUser);
    usersService.findByEmailWithPassword.mockResolvedValue({
      ...localUser,
      passwordHash: 'new-hash',
    } as User);

    await authService.resetPassword(rawToken, newPassword);

    await expect(
      authService.validateCredentials(localUser.email!, oldPassword),
    ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
  });

  it('rejects invalid or expired reset tokens', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(null);

    await expect(
      authService.resetPassword('invalid-token', newPassword),
    ).rejects.toThrow(new BadRequestException(PASSWORD_RESET_INVALID_MESSAGE));

    expect(usersService.updatePassword).not.toHaveBeenCalled();
  });

  it('rejects token reuse after a successful reset', async () => {
    passwordResetServiceMock.consumeResetToken
      .mockResolvedValueOnce(userId)
      .mockResolvedValueOnce(null);
    usersService.findByIdWithPassword.mockResolvedValue(localUser);

    await authService.resetPassword(rawToken, newPassword);

    await expect(
      authService.resetPassword(rawToken, newPassword),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects reusing the current password', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue(localUser);
    mockedBcrypt.compare.mockImplementation(async (plain, hash) => {
      return plain === oldPassword && hash === 'old-hash';
    });

    await expect(
      authService.resetPassword(rawToken, oldPassword),
    ).rejects.toThrow(
      new BadRequestException(
        'New password must be different from your current password',
      ),
    );
  });

  it('rejects reset for blocked accounts', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue({
      ...localUser,
      isBlocked: true,
    } as User);

    await expect(
      authService.resetPassword(rawToken, newPassword),
    ).rejects.toThrow(UnauthorizedException);

    expect(usersService.updatePassword).not.toHaveBeenCalled();
  });

  it('rejects reset for inactive accounts', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue({
      ...localUser,
      isActive: false,
    } as User);

    await expect(
      authService.resetPassword(rawToken, newPassword),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects reset for OAuth-only accounts with a generic invalid message', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue({
      ...localUser,
      provider: AuthProvider.GOOGLE,
      passwordHash: null,
    } as User);

    await expect(
      authService.resetPassword(rawToken, newPassword),
    ).rejects.toThrow(new BadRequestException(PASSWORD_RESET_INVALID_MESSAGE));
  });

  it('rejects refresh tokens after password reset via tokensInvalidBefore', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue(localUser);

    await authService.resetPassword(rawToken, newPassword);

    jwtService.verify.mockReturnValue(refreshPayload);
    sessionsService.claimSessionForRotation.mockResolvedValue({
      userId,
      tokenId: refreshPayload.jti,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      lastUsedAt: new Date().toISOString(),
      userAgent: 'jest',
      ipAddress: '127.0.0.1',
      rotatedFrom: null,
    });
    usersService.findById.mockResolvedValue({
      ...localUser,
      tokensInvalidBefore: new Date(Date.now() + 60_000),
    } as User);

    await expect(
      authService.refreshTokens('old-refresh-token'),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('prevents cross-user reset because token resolves to a single user id', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(otherUserId);
    usersService.findByIdWithPassword.mockResolvedValue({
      ...localUser,
      id: otherUserId,
      email: 'other@example.com',
    } as User);

    await authService.resetPassword(rawToken, newPassword);

    expect(usersService.updatePassword).toHaveBeenCalledWith(
      otherUserId,
      'new-hash',
    );
    expect(usersService.updatePassword).not.toHaveBeenCalledWith(
      userId,
      expect.anything(),
    );
  });

  it('does not return password material from resetPassword', async () => {
    passwordResetServiceMock.consumeResetToken.mockResolvedValue(userId);
    usersService.findByIdWithPassword.mockResolvedValue(localUser);

    const result = await authService.resetPassword(rawToken, newPassword);

    expect(result).toBeUndefined();
    expect(JSON.stringify(result ?? {})).not.toContain('new-hash');
    expect(JSON.stringify(result ?? {})).not.toContain(rawToken);
  });
});
