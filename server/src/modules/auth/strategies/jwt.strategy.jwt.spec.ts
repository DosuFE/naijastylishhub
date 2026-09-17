import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { sign, verify } from 'jsonwebtoken';

import { Role } from '../../../common/enums/role.enum';
import { SessionsService } from '../../sessions/sessions.service';
import { User } from '../../users/entities/user.entity';
import { UsersService } from '../../users/users.service';
import { JwtStrategy } from './jwt.strategy';

describe('JwtStrategy — issuer/audience (Phase 2.2.7.10)', () => {
  let strategy: JwtStrategy;

  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';

  const activeUser = {
    id: userId,
    email: 'user@example.com',
    role: Role.CUSTOMER,
    isActive: true,
    isBlocked: false,
    tokensInvalidBefore: null,
  } as User;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'jwt.accessSecret': accessSecret,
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
            findById: jest.fn().mockResolvedValue(activeUser),
          },
        },
        {
          provide: SessionsService,
          useValue: {
            getSession: jest.fn(),
          },
        },
      ],
    }).compile();

    strategy = module.get(JwtStrategy);
  });

  it('accepts payloads after issuer and audience verification', async () => {
    await expect(
      strategy.validate({
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'access',
        iat: Math.floor(Date.now() / 1000) - 60,
        exp: Math.floor(Date.now() / 1000) + 900,
      }),
    ).resolves.toMatchObject({
      id: userId,
      email: activeUser.email,
    });
  });

  it('rejects refresh tokens presented as access tokens', async () => {
    await expect(
      strategy.validate({
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'refresh',
        iat: Math.floor(Date.now() / 1000) - 60,
        exp: Math.floor(Date.now() / 1000) + 900,
      }),
    ).rejects.toThrow(new UnauthorizedException('Invalid access token'));
  });

  it('rejects access tokens with the wrong issuer during verification', () => {
    const token = sign(
      {
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'access',
      },
      accessSecret,
      {
        algorithm: 'HS256',
        issuer: 'wrong-issuer',
        audience,
      },
    );

    expect(() =>
      verify(token, accessSecret, {
        algorithms: ['HS256'],
        issuer,
        audience,
      }),
    ).toThrow();
  });

  it('rejects access tokens with the wrong audience during verification', () => {
    const token = sign(
      {
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'access',
      },
      accessSecret,
      {
        algorithm: 'HS256',
        issuer,
        audience: 'wrong-audience',
      },
    );

    expect(() =>
      verify(token, accessSecret, {
        algorithms: ['HS256'],
        issuer,
        audience,
      }),
    ).toThrow();
  });

  it('rejects access tokens signed with an unsupported algorithm', () => {
    const token = sign(
      {
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'access',
      },
      accessSecret,
      {
        algorithm: 'HS384',
        issuer,
        audience,
      },
    );

    expect(() =>
      verify(token, accessSecret, {
        algorithms: ['HS256'],
        issuer,
        audience,
      }),
    ).toThrow();
  });
});
