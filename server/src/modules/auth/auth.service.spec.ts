import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';

jest.mock('crypto', () => ({
  ...jest.requireActual<typeof import('crypto')>('crypto'),
  randomUUID: jest.fn(() => '33333333-3333-3333-3333-333333333333'),
}));

import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { Role } from '../../common/enums/role.enum';
import { UserGender } from '../../common/enums/user.enum';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification/email-verification.service';
import { PasswordResetService } from './password-reset/password-reset.service';
import { LoginAttemptService } from './login-attempt/login-attempt.service';
import { AuditLogService } from '../audit/audit-log.service';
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

const auditLogServiceMock = {
  recordAfterMutation: jest.fn(async (write: () => Promise<unknown>) =>
    write(),
  ),
  recordPasswordChanged: jest.fn(),
};

describe('AuthService — refresh token rotation (Phase 2.2.7.3)', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let sessionsService: jest.Mocked<SessionsService>;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  const userId = '11111111-1111-1111-1111-111111111111';
  const oldTokenId = '22222222-2222-2222-2222-222222222222';
  const newTokenId = '33333333-3333-3333-3333-333333333333';

  const activeUser = {
    id: userId,
    firstName: 'Test',
    lastName: 'User',
    email: 'test@example.com',
    phone: null,
    passwordHash: 'hash',
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    providerId: null,
    avatarUrl: null,
    gender: UserGender.UNDISCLOSED,
    dateOfBirth: null,
    isEmailVerified: true,
    isPhoneVerified: false,
    isActive: true,
    isBlocked: false,
    blockedReason: null,
    acceptsMarketingEmails: true,
    lastLoginAt: null,
    tokensInvalidBefore: null,
    passwordChangedAt: null,
  } as User;

  const refreshPayload: RefreshTokenPayload = {
    sub: userId,
    email: activeUser.email,
    role: Role.CUSTOMER,
    type: 'refresh',
    jti: oldTokenId,
    iat: Math.floor(Date.now() / 1000) - 60,
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  const liveSession = {
    userId,
    tokenId: oldTokenId,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    lastUsedAt: new Date().toISOString(),
    userAgent: 'jest',
    ipAddress: '127.0.0.1',
    rotatedFrom: null,
  };

  beforeEach(async () => {
    usersService = {
      findById: jest.fn(),
      invalidateTokensBefore: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<UsersService>;

    sessionsService = {
      getSession: jest.fn(),
      claimSessionForRotation: jest.fn(),
      touchSession: jest.fn().mockResolvedValue(undefined),
      revokeSession: jest.fn().mockResolvedValue(undefined),
      revokeAllSessions: jest.fn().mockResolvedValue(2),
      createSession: jest.fn().mockResolvedValue(undefined),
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
          'jwt.issuer': 'naijastylehub',
          'jwt.audience': 'naijastylehub-client',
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
    } as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: SessionsService, useValue: sessionsService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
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
          useValue: auditLogServiceMock,
        },
      ],
    }).compile();

    authService = module.get(AuthService);

    jwtService.verify.mockReturnValue(refreshPayload);

    jwtService.sign.mockImplementation((payload: { type?: string }) => {
      if (payload.type === 'refresh') {
        return 'new-refresh-token';
      }

      return 'new-access-token';
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rotates tokens on a valid refresh', async () => {
    sessionsService.claimSessionForRotation.mockResolvedValue(liveSession);
    usersService.findById.mockResolvedValue(activeUser);

    const result = await authService.refreshTokens('valid-refresh-token');

    expect(sessionsService.claimSessionForRotation).toHaveBeenCalledWith(
      oldTokenId,
      userId,
    );
    expect(sessionsService.createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        userId,
        rotatedFrom: oldTokenId,
      }),
      expect.any(Number),
    );
    expect(sessionsService.revokeAllSessions).not.toHaveBeenCalled();
    expect(usersService.invalidateTokensBefore).not.toHaveBeenCalled();
    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).toBe('new-refresh-token');
  });

  it('rejects reuse of a rotated refresh token and invalidates all sessions', async () => {
    sessionsService.claimSessionForRotation.mockResolvedValue(null);

    await expect(
      authService.refreshTokens('reused-refresh-token'),
    ).rejects.toThrow(
      new UnauthorizedException(
        'This session has expired. Please sign in again.',
      ),
    );

    expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(userId);
    expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
      userId,
      expect.any(Date),
    );
    expect(sessionsService.touchSession).not.toHaveBeenCalled();
    expect(sessionsService.createSession).not.toHaveBeenCalled();
  });

  it('rejects refresh when session claim fails for mismatched ownership', async () => {
    sessionsService.claimSessionForRotation.mockResolvedValue(null);

    await expect(
      authService.refreshTokens('mismatched-refresh-token'),
    ).rejects.toThrow(
      new UnauthorizedException(
        'This session has expired. Please sign in again.',
      ),
    );

    expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(userId);
    expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
      userId,
      expect.any(Date),
    );
  });

  it('rejects refresh tokens issued before tokensInvalidBefore', async () => {
    sessionsService.claimSessionForRotation.mockResolvedValue(liveSession);
    usersService.findById.mockResolvedValue({
      ...activeUser,
      tokensInvalidBefore: new Date(Date.now() + 60_000),
    } as User);

    await expect(
      authService.refreshTokens('globally-revoked-refresh-token'),
    ).rejects.toThrow(
      new UnauthorizedException(
        'This session has expired. Please sign in again.',
      ),
    );

    expect(sessionsService.revokeSession).not.toHaveBeenCalled();
    expect(sessionsService.createSession).not.toHaveBeenCalled();
  });

  it('does not issue a new session when reuse invalidation runs', async () => {
    sessionsService.claimSessionForRotation.mockResolvedValue(null);

    await expect(authService.refreshTokens('reused-token')).rejects.toThrow(
      UnauthorizedException,
    );

    expect(sessionsService.createSession).not.toHaveBeenCalled();
  });
});

describe('AuthService — logout & revocation (Phase 2.2.7.4)', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let sessionsService: jest.Mocked<SessionsService>;
  let jwtService: jest.Mocked<JwtService>;
  let configService: jest.Mocked<ConfigService>;

  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '99999999-9999-9999-9999-999999999999';
  const tokenId = '22222222-2222-2222-2222-222222222222';
  const otherTokenId = '44444444-4444-4444-4444-444444444444';

  const refreshPayload: RefreshTokenPayload = {
    sub: userId,
    email: 'test@example.com',
    role: Role.CUSTOMER,
    type: 'refresh',
    jti: tokenId,
    iat: Math.floor(Date.now() / 1000) - 60,
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  const liveSession = {
    userId,
    tokenId,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    lastUsedAt: new Date().toISOString(),
    userAgent: 'jest',
    ipAddress: '127.0.0.1',
    rotatedFrom: null,
  };

  beforeEach(async () => {
    usersService = {
      invalidateTokensBefore: jest.fn().mockResolvedValue(undefined),
    } as unknown as jest.Mocked<UsersService>;

    sessionsService = {
      getSession: jest.fn(),
      revokeSession: jest.fn().mockResolvedValue(undefined),
      revokeAllSessions: jest.fn().mockResolvedValue(2),
    } as unknown as jest.Mocked<SessionsService>;

    jwtService = {
      verify: jest.fn(),
      sign: jest.fn(),
    } as unknown as jest.Mocked<JwtService>;

    configService = {
      getOrThrow: jest.fn((key: string) => {
        const values: Record<string, string> = {
          'jwt.accessSecret': 'access-secret-access-secret-access-se',
          'jwt.refreshSecret': 'refresh-secret-refresh-secret-refre',
          'jwt.issuer': 'naijastylehub',
          'jwt.audience': 'naijastylehub-client',
        };

        return values[key];
      }),
    } as unknown as jest.Mocked<ConfigService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: SessionsService, useValue: sessionsService },
        { provide: JwtService, useValue: jwtService },
        { provide: ConfigService, useValue: configService },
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
          useValue: auditLogServiceMock,
        },
      ],
    }).compile();

    authService = module.get(AuthService);
  });

  it('logout revokes only the session for the presented refresh token', async () => {
    jwtService.verify.mockReturnValue(refreshPayload);

    await authService.logout('valid-refresh-token');

    expect(sessionsService.revokeSession).toHaveBeenCalledWith(tokenId, userId);
    expect(sessionsService.revokeAllSessions).not.toHaveBeenCalled();
    expect(usersService.invalidateTokensBefore).not.toHaveBeenCalled();
  });

  it('logout is idempotent for invalid refresh tokens', async () => {
    jwtService.verify.mockImplementation(() => {
      throw new Error('invalid');
    });

    await expect(authService.logout('bad-token')).resolves.toBeUndefined();

    expect(sessionsService.revokeSession).not.toHaveBeenCalled();
  });

  it('logout is idempotent when the session is already revoked', async () => {
    jwtService.verify.mockReturnValue(refreshPayload);

    await authService.logout('already-revoked-refresh-token');

    expect(sessionsService.revokeSession).toHaveBeenCalledWith(tokenId, userId);
    expect(sessionsService.revokeAllSessions).not.toHaveBeenCalled();
  });

  it('revokeSession revokes an owned session', async () => {
    sessionsService.getSession.mockResolvedValue(liveSession);

    await authService.revokeSession(userId, tokenId);

    expect(sessionsService.revokeSession).toHaveBeenCalledWith(tokenId, userId);
  });

  it('revokeSession rejects another user session (IDOR)', async () => {
    sessionsService.getSession.mockResolvedValue({
      ...liveSession,
      userId: otherUserId,
      tokenId: otherTokenId,
    });

    await expect(
      authService.revokeSession(userId, otherTokenId),
    ).rejects.toThrow(new UnauthorizedException('Session not found'));

    expect(sessionsService.revokeSession).not.toHaveBeenCalled();
  });

  it('revokeSession is idempotent when the session is already gone', async () => {
    sessionsService.getSession.mockResolvedValue(null);

    await expect(
      authService.revokeSession(userId, tokenId),
    ).resolves.toBeUndefined();

    expect(sessionsService.revokeSession).toHaveBeenCalledWith(tokenId, userId);
  });

  it('logoutAll revokes every session and bumps tokensInvalidBefore', async () => {
    const revokedCount = await authService.logoutAll(userId);

    expect(revokedCount).toBe(2);
    expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(userId);
    expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
      userId,
      expect.any(Date),
    );
  });

  it('revokeUserSessions uses the same global invalidation path as logoutAll', async () => {
    await authService.revokeUserSessions(userId);

    expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(userId);
    expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
      userId,
      expect.any(Date),
    );
  });

  it('logoutAll only targets the authenticated user', async () => {
    await authService.logoutAll(userId);

    expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(userId);
    expect(sessionsService.revokeAllSessions).not.toHaveBeenCalledWith(
      otherUserId,
    );
  });
});

describe('AuthService — session management (Phase 2.2.7.5)', () => {
  let authService: AuthService;
  let sessionsService: jest.Mocked<SessionsService>;

  const userId = '11111111-1111-1111-1111-111111111111';
  const sessionId = '22222222-2222-2222-2222-222222222222';

  beforeEach(async () => {
    sessionsService = {
      listSessions: jest.fn(),
    } as unknown as jest.Mocked<SessionsService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: {} },
        { provide: JwtService, useValue: {} },
        {
          provide: ConfigService,
          useValue: { get: jest.fn(), getOrThrow: jest.fn() },
        },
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
          useValue: auditLogServiceMock,
        },
      ],
    }).compile();

    authService = module.get(AuthService);
  });

  it('forwards the authenticated session id when listing sessions', async () => {
    sessionsService.listSessions.mockResolvedValue([]);

    await authService.listSessions(userId, sessionId);

    expect(sessionsService.listSessions).toHaveBeenCalledWith(
      userId,
      sessionId,
    );
  });
});
