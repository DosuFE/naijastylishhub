import { ValidationPipe, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';

import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Role } from '../../common/enums/role.enum';
import { UserGender } from '../../common/enums/user.enum';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { SessionsService } from '../sessions/sessions.service';
import { User } from './entities/user.entity';
import { UserProfile } from './types/user-profile.type';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

describe('Users Profile API (Phase 2.2.9)', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let usersService: jest.Mocked<
    Pick<UsersService, 'getProfile' | 'updateProfile'>
  >;

  const profile: UserProfile = {
    id: userId,
    firstName: 'Ada',
    lastName: 'Okafor',
    fullName: 'Ada Okafor',
    email: 'ada@example.com',
    phone: null,
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    avatarUrl: null,
    gender: UserGender.UNDISCLOSED,
    dateOfBirth: null,
    isEmailVerified: true,
    isPhoneVerified: false,
    acceptsMarketingEmails: true,
    lastLoginAt: null,
    createdAt: new Date('2025-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  const signAccessToken = (
    sub: string,
    email: string,
    role: Role = Role.CUSTOMER,
  ) =>
    sign({ sub, email, role, type: 'access' }, accessSecret, {
      algorithm: 'HS256',
      issuer,
      audience,
      expiresIn: '15m',
    });

  async function createApp() {
    usersService = {
      getProfile: jest.fn().mockResolvedValue(profile),
      updateProfile: jest.fn().mockResolvedValue({
        ...profile,
        firstName: 'Chidinma',
        fullName: 'Chidinma Okafor',
      }),
    };

    const usersLookup: Pick<UsersService, 'findById'> = {
      findById: jest.fn().mockResolvedValue({
        id: userId,
        email: profile.email,
        role: profile.role,
        isActive: true,
        isBlocked: false,
        tokensInvalidBefore: null,
      }),
    };

    const sessionsService: Pick<SessionsService, 'getSession'> = {
      getSession: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        PassportModule.register({ defaultStrategy: 'jwt', session: false }),
        JwtModule.register({
          secret: accessSecret,
          signOptions: { expiresIn: '15m' },
        }),
      ],
      controllers: [UsersController],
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
          useValue: { ...usersService, ...usersLookup },
        },
        { provide: SessionsService, useValue: sessionsService },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    const nestApp = module.createNestApplication();
    nestApp.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await nestApp.init();

    return { app: nestApp };
  }

  beforeEach(async () => {
    ({ app } = await createApp());
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns 401 for GET /users/me without JWT', async () => {
    await request(app.getHttpServer()).get('/users/me').expect(401);
  });

  it('returns sanitized profile for GET /users/me with JWT', async () => {
    const token = signAccessToken(userId, profile.email!);

    const response = await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body.data).toEqual(
      expect.objectContaining({
        id: userId,
        firstName: 'Ada',
        email: profile.email,
      }),
    );
    expect(JSON.stringify(response.body.data)).not.toMatch(
      /passwordHash|providerId|tokensInvalidBefore|blockedReason/,
    );
    expect(usersService.getProfile).toHaveBeenCalledWith(userId);
  });

  it('updates allowed profile fields via PATCH /users/me', async () => {
    const token = signAccessToken(userId, profile.email!);

    const response = await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ firstName: 'Chidinma' })
      .expect(200);

    expect(response.body.data.firstName).toBe('Chidinma');
    expect(usersService.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ id: userId }),
      { firstName: 'Chidinma' },
      expect.any(Object),
    );
  });

  it('rejects role injection with 400', async () => {
    const token = signAccessToken(userId, profile.email!);

    await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ role: Role.ADMIN })
      .expect(400);

    expect(usersService.updateProfile).not.toHaveBeenCalled();
  });

  it('rejects protected field injection with 400', async () => {
    const token = signAccessToken(userId, profile.email!);

    await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ isBlocked: true, isEmailVerified: true })
      .expect(400);

    expect(usersService.updateProfile).not.toHaveBeenCalled();
  });

  it('rejects empty PATCH body with 400', async () => {
    const token = signAccessToken(userId, profile.email!);

    usersService.updateProfile.mockRejectedValueOnce(
      new BadRequestException('At least one profile field must be provided'),
    );

    await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);
  });

  it('binds avatarPublicId via PATCH /users/me', async () => {
    const token = signAccessToken(userId, profile.email!);
    const avatarPublicId = `users/${userId}/1723890000-ab12cd34.webp`;

    usersService.updateProfile.mockResolvedValueOnce({
      ...profile,
      avatarUrl: `http://localhost:5000/uploads/${avatarPublicId}`,
    });

    const response = await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarPublicId })
      .expect(200);

    expect(response.body.data.avatarUrl).toContain(avatarPublicId);
    expect(usersService.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ id: userId }),
      { avatarPublicId },
      expect.any(Object),
    );
  });

  it('rejects avatarUrl injection with 400', async () => {
    const token = signAccessToken(userId, profile.email!);

    await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatarUrl: 'https://evil.example/avatar.jpg' })
      .expect(400);

    expect(usersService.updateProfile).not.toHaveBeenCalled();
  });

  it('rejects userId injection alongside avatarPublicId with 400', async () => {
    const token = signAccessToken(userId, profile.email!);

    await request(app.getHttpServer())
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        userId: '22222222-2222-2222-2222-222222222222',
        avatarPublicId: `users/${userId}/1723890000-ab12cd34.webp`,
      })
      .expect(400);

    expect(usersService.updateProfile).not.toHaveBeenCalled();
  });
});
