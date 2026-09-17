import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';
import { UserGender } from '../../../common/enums/user.enum';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/users.service';
import { SessionsService } from '../../sessions/sessions.service';
import { JwtPayload } from '../types/jwt-payload.type';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy — global revocation (Phase 2.2.7.4)', () => {
  let strategy: JwtStrategy;
  let usersService: jest.Mocked<UsersService>;
  let sessionsService: jest.Mocked<SessionsService>;

  const userId = '11111111-1111-1111-1111-111111111111';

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

  const accessPayload: JwtPayload = {
    sub: userId,
    email: activeUser.email,
    role: Role.CUSTOMER,
    type: 'access',
    iat: Math.floor(Date.now() / 1000) - 120,
    exp: Math.floor(Date.now() / 1000) + 900,
  };

  beforeEach(async () => {
    usersService = {
      findById: jest.fn(),
    } as unknown as jest.Mocked<UsersService>;

    sessionsService = {
      getSession: jest.fn(),
    } as unknown as jest.Mocked<SessionsService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': 'access-secret-access-secret-access-se',
                'jwt.issuer': 'naijastylehub',
                'jwt.audience': 'naijastylehub-client',
              };

              return values[key];
            }),
          },
        },
        { provide: UsersService, useValue: usersService },
        { provide: SessionsService, useValue: sessionsService },
      ],
    }).compile();

    strategy = module.get(JwtStrategy);
  });

  it('accepts access tokens issued after tokensInvalidBefore', async () => {
    usersService.findById.mockResolvedValue({
      ...activeUser,
      tokensInvalidBefore: new Date((accessPayload.iat! - 60) * 1000),
    } as User);

    await expect(strategy.validate(accessPayload)).resolves.toEqual({
      id: userId,
      email: activeUser.email,
      role: Role.CUSTOMER,
    });
  });

  it('rejects access tokens issued before tokensInvalidBefore', async () => {
    usersService.findById.mockResolvedValue({
      ...activeUser,
      tokensInvalidBefore: new Date((accessPayload.iat! + 60) * 1000),
    } as User);

    await expect(strategy.validate(accessPayload)).rejects.toThrow(
      new UnauthorizedException(
        'This session has expired. Please sign in again.',
      ),
    );
  });
});

describe('JwtStrategy — session identity (Phase 2.2.7.5)', () => {
  let strategy: JwtStrategy;
  let usersService: jest.Mocked<UsersService>;
  let sessionsService: jest.Mocked<SessionsService>;

  const userId = '11111111-1111-1111-1111-111111111111';
  const sessionId = '22222222-2222-2222-2222-222222222222';

  const activeUser = {
    id: userId,
    email: 'test@example.com',
    role: Role.CUSTOMER,
    isActive: true,
    isBlocked: false,
    tokensInvalidBefore: null,
  } as User;

  beforeEach(async () => {
    usersService = {
      findById: jest.fn().mockResolvedValue(activeUser),
    } as unknown as jest.Mocked<UsersService>;

    sessionsService = {
      getSession: jest.fn().mockResolvedValue({
        userId,
        tokenId: sessionId,
        createdAt: '2026-01-01T00:00:00.000Z',
        expiresAt: '2026-01-08T00:00:00.000Z',
        lastUsedAt: '2026-01-04T00:00:00.000Z',
        userAgent: 'jest',
        ipAddress: '127.0.0.1',
        rotatedFrom: null,
      }),
    } as unknown as jest.Mocked<SessionsService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': 'access-secret-access-secret-access-se',
                'jwt.issuer': 'naijastylehub',
                'jwt.audience': 'naijastylehub-client',
              };

              return values[key];
            }),
          },
        },
        { provide: UsersService, useValue: usersService },
        { provide: SessionsService, useValue: sessionsService },
      ],
    }).compile();

    strategy = module.get(JwtStrategy);
  });

  it('returns sessionId when the access token includes a valid jti', async () => {
    await expect(
      strategy.validate({
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'access',
        jti: sessionId,
        iat: Math.floor(Date.now() / 1000) - 60,
        exp: Math.floor(Date.now() / 1000) + 900,
      }),
    ).resolves.toEqual({
      id: userId,
      email: activeUser.email,
      role: Role.CUSTOMER,
      sessionId,
    });
  });

  it('accepts legacy access tokens without jti for backward compatibility', async () => {
    await expect(
      strategy.validate({
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'access',
        iat: Math.floor(Date.now() / 1000) - 60,
        exp: Math.floor(Date.now() / 1000) + 900,
      }),
    ).resolves.toEqual({
      id: userId,
      email: activeUser.email,
      role: Role.CUSTOMER,
    });
  });
});

describe('JwtStrategy — session revocation (Phase 2.2.7.9)', () => {
  let strategy: JwtStrategy;
  let usersService: jest.Mocked<UsersService>;
  let sessionsService: jest.Mocked<SessionsService>;

  const userId = '11111111-1111-1111-1111-111111111111';
  const sessionId = '22222222-2222-2222-2222-222222222222';

  const activeUser = {
    id: userId,
    email: 'test@example.com',
    role: Role.CUSTOMER,
    isActive: true,
    isBlocked: false,
    tokensInvalidBefore: null,
  } as User;

  beforeEach(async () => {
    usersService = {
      findById: jest.fn().mockResolvedValue(activeUser),
    } as unknown as jest.Mocked<UsersService>;

    sessionsService = {
      getSession: jest.fn(),
    } as unknown as jest.Mocked<SessionsService>;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': 'access-secret-access-secret-access-se',
                'jwt.issuer': 'naijastylehub',
                'jwt.audience': 'naijastylehub-client',
              };

              return values[key];
            }),
          },
        },
        { provide: UsersService, useValue: usersService },
        { provide: SessionsService, useValue: sessionsService },
      ],
    }).compile();

    strategy = module.get(JwtStrategy);
  });

  it('rejects access tokens when the backing session was revoked', async () => {
    sessionsService.getSession.mockResolvedValue(null);

    await expect(
      strategy.validate({
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'access',
        jti: sessionId,
        iat: Math.floor(Date.now() / 1000) - 60,
        exp: Math.floor(Date.now() / 1000) + 900,
      }),
    ).rejects.toThrow(
      new UnauthorizedException(
        'This session has expired. Please sign in again.',
      ),
    );
  });
});

describe('JwtStrategy — stale role claim (Phase 2.2.8.4)', () => {
  let strategy: JwtStrategy;
  let usersService: jest.Mocked<Pick<UsersService, 'findById'>>;

  const userId = '11111111-1111-1111-1111-111111111111';

  beforeEach(async () => {
    usersService = {
      findById: jest.fn().mockResolvedValue({
        id: userId,
        email: 'user@example.com',
        role: Role.ADMIN,
        isActive: true,
        isBlocked: false,
        tokensInvalidBefore: null,
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': 'access-secret-access-secret-access-se',
                'jwt.issuer': 'naijastylehub',
                'jwt.audience': 'naijastylehub-client',
              };

              return values[key];
            }),
          },
        },
        { provide: UsersService, useValue: usersService },
        {
          provide: SessionsService,
          useValue: { getSession: jest.fn() },
        },
      ],
    }).compile();

    strategy = module.get(JwtStrategy);
  });

  it('rejects access tokens whose role claim no longer matches the database role', async () => {
    await expect(
      strategy.validate({
        sub: userId,
        email: 'user@example.com',
        role: Role.CUSTOMER,
        type: 'access',
        iat: Math.floor(Date.now() / 1000) - 60,
        exp: Math.floor(Date.now() / 1000) + 900,
      }),
    ).rejects.toThrow(new UnauthorizedException('Invalid access token'));
  });

  it('accepts access tokens when the role claim matches the updated database role', async () => {
    await expect(
      strategy.validate({
        sub: userId,
        email: 'user@example.com',
        role: Role.ADMIN,
        type: 'access',
        iat: Math.floor(Date.now() / 1000) - 60,
        exp: Math.floor(Date.now() / 1000) + 900,
      }),
    ).resolves.toEqual({
      id: userId,
      email: 'user@example.com',
      role: Role.ADMIN,
    });
  });

  it('rejects access tokens issued before tokensInvalidAfter a role change', async () => {
    const invalidatedAt = new Date();
    usersService.findById.mockResolvedValue({
      id: userId,
      email: 'user@example.com',
      role: Role.ADMIN,
      isActive: true,
      isBlocked: false,
      tokensInvalidBefore: invalidatedAt,
    } as User);

    await expect(
      strategy.validate({
        sub: userId,
        email: 'user@example.com',
        role: Role.ADMIN,
        type: 'access',
        iat: Math.floor(invalidatedAt.getTime() / 1000) - 120,
        exp: Math.floor(Date.now() / 1000) + 900,
      }),
    ).rejects.toThrow(
      new UnauthorizedException(
        'This session has expired. Please sign in again.',
      ),
    );
  });
});

describe('JwtStrategy — account state (Phase 2.2.8.7)', () => {
  let strategy: JwtStrategy;
  let usersService: jest.Mocked<Pick<UsersService, 'findById'>>;

  const userId = '11111111-1111-1111-1111-111111111111';

  const payload = {
    sub: userId,
    email: 'user@example.com',
    role: Role.CUSTOMER,
    type: 'access' as const,
    iat: Math.floor(Date.now() / 1000) - 60,
    exp: Math.floor(Date.now() / 1000) + 900,
  };

  beforeEach(async () => {
    usersService = {
      findById: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': 'access-secret-access-secret-access-se',
                'jwt.issuer': 'naijastylehub',
                'jwt.audience': 'naijastylehub-client',
              };

              return values[key];
            }),
          },
        },
        { provide: UsersService, useValue: usersService },
        {
          provide: SessionsService,
          useValue: { getSession: jest.fn() },
        },
      ],
    }).compile();

    strategy = module.get(JwtStrategy);
  });

  it('rejects blocked accounts', async () => {
    usersService.findById.mockResolvedValue({
      id: userId,
      email: payload.email,
      role: Role.CUSTOMER,
      isActive: true,
      isBlocked: true,
      tokensInvalidBefore: null,
    } as User);

    await expect(strategy.validate(payload)).rejects.toThrow(
      new UnauthorizedException('Your account has been blocked'),
    );
  });

  it('rejects inactive accounts', async () => {
    usersService.findById.mockResolvedValue({
      id: userId,
      email: payload.email,
      role: Role.CUSTOMER,
      isActive: false,
      isBlocked: false,
      tokensInvalidBefore: null,
    } as User);

    await expect(strategy.validate(payload)).rejects.toThrow(
      new UnauthorizedException('Your account is inactive'),
    );
  });
});
