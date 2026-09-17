import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';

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

describe('AuthService — JWT issuer/audience (Phase 2.2.7.10)', () => {
  let authService: AuthService;
  let jwtService: JwtService;

  const accessSecret = 'access-secret-access-secret-access-se';
  const refreshSecret = 'refresh-secret-refresh-secret-refre';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';
  const tokenId = '22222222-2222-2222-2222-222222222222';

  const user = {
    id: userId,
    email: 'user@example.com',
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    isEmailVerified: true,
    isActive: true,
    isBlocked: false,
  } as User;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        JwtService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': accessSecret,
                'jwt.refreshSecret': refreshSecret,
                'jwt.accessExpiresIn': '15m',
                'jwt.refreshExpiresIn': '7d',
                'jwt.issuer': issuer,
                'jwt.audience': audience,
              };

              return values[key] ?? defaultValue;
            }),
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': accessSecret,
                'jwt.refreshSecret': refreshSecret,
                'jwt.issuer': issuer,
                'jwt.audience': audience,
              };

              return values[key];
            }),
          },
        },
        {
          provide: UsersService,
          useValue: {
            findById: jest.fn().mockResolvedValue(user),
          },
        },
        {
          provide: SessionsService,
          useValue: {
            claimSessionForRotation: jest.fn().mockResolvedValue({
              userId,
              tokenId,
              createdAt: new Date().toISOString(),
              expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
              lastUsedAt: new Date().toISOString(),
              userAgent: 'jest',
              ipAddress: '127.0.0.1',
              rotatedFrom: null,
            }),
            createSession: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: EmailVerificationService,
          useValue: {},
        },
        {
          provide: PasswordResetService,
          useValue: {},
        },
        {
          provide: LoginAttemptService,
          useValue: {},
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
    jwtService = module.get(JwtService);
  });

  it('issues access and refresh tokens with issuer and audience claims', async () => {
    const tokens = await authService['issueTokens'](user, {});

    const accessPayload = jwtService.decode(tokens.accessToken);
    const refreshPayload = jwtService.decode(tokens.refreshToken);

    expect(accessPayload.iss).toBe(issuer);
    expect(accessPayload.aud).toBe(audience);
    expect(accessPayload.type).toBe('access');
    expect(refreshPayload.iss).toBe(issuer);
    expect(refreshPayload.aud).toBe(audience);
    expect(refreshPayload.type).toBe('refresh');
  });

  it('rejects refresh tokens with the wrong issuer', async () => {
    const badToken = sign(
      {
        sub: userId,
        email: user.email,
        role: Role.CUSTOMER,
        type: 'refresh',
        jti: tokenId,
      },
      refreshSecret,
      {
        algorithm: 'HS256',
        issuer: 'wrong-issuer',
        audience,
      },
    );

    await expect(authService.refreshTokens(badToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects refresh tokens with the wrong audience', async () => {
    const badToken = sign(
      {
        sub: userId,
        email: user.email,
        role: Role.CUSTOMER,
        type: 'refresh',
        jti: tokenId,
      },
      refreshSecret,
      {
        algorithm: 'HS256',
        issuer,
        audience: 'wrong-audience',
      },
    );

    await expect(authService.refreshTokens(badToken)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects access tokens presented to the refresh endpoint', async () => {
    const accessToken = sign(
      {
        sub: userId,
        email: user.email,
        role: Role.CUSTOMER,
        type: 'access',
        jti: tokenId,
      },
      refreshSecret,
      {
        algorithm: 'HS256',
        issuer,
        audience,
      },
    );

    await expect(authService.refreshTokens(accessToken)).rejects.toThrow(
      new UnauthorizedException('Invalid refresh token'),
    );
  });
});
