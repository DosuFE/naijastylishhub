import {
  ForbiddenException,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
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
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AdminsController } from './admins.controller';
import { AdminsService } from './admins.service';
import { AdminUserSummary } from './types/admin-user-summary.type';

describe('Admin User Moderation API (Phase 2.2.8.3)', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';

  const adminActorId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const customerActorId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const designerActorId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  const targetUserId = '11111111-1111-1111-1111-111111111111';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let adminsService: jest.Mocked<
    Pick<AdminsService, 'listUsers' | 'getUser' | 'blockUser' | 'activateUser'>
  >;
  let usersService: jest.Mocked<Pick<UsersService, 'findById'>>;

  const adminSummary: AdminUserSummary = {
    id: targetUserId,
    firstName: 'Ada',
    lastName: 'Okafor',
    fullName: 'Ada Okafor',
    email: 'ada@example.com',
    phone: null,
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    avatarUrl: null,
    isEmailVerified: true,
    isPhoneVerified: false,
    isActive: true,
    isBlocked: false,
    blockedReason: null,
    lastLoginAt: null,
    createdAt: new Date('2025-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
  };

  const signAccessToken = (role: Role, sub: string, email: string): string =>
    sign(
      {
        sub,
        email,
        role,
        type: 'access',
      },
      accessSecret,
      {
        algorithm: 'HS256',
        issuer,
        audience,
        expiresIn: '15m',
      },
    );

  async function createApp() {
    adminsService = {
      listUsers: jest.fn().mockResolvedValue({
        items: [adminSummary],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      }),
      getUser: jest.fn().mockResolvedValue(adminSummary),
      blockUser: jest.fn().mockResolvedValue({
        ...adminSummary,
        isBlocked: true,
        blockedReason: 'Policy violation',
      }),
      activateUser: jest.fn().mockResolvedValue({
        ...adminSummary,
        isBlocked: false,
      }),
    };

    usersService = {
      findById: jest.fn().mockImplementation(async (id: string) => {
        const records: Record<string, Partial<User>> = {
          [adminActorId]: {
            id: adminActorId,
            email: 'admin@example.com',
            role: Role.ADMIN,
            isActive: true,
            isBlocked: false,
            tokensInvalidBefore: null,
          },
          [customerActorId]: {
            id: customerActorId,
            email: 'customer@example.com',
            role: Role.CUSTOMER,
            isActive: true,
            isBlocked: false,
            tokensInvalidBefore: null,
          },
          [designerActorId]: {
            id: designerActorId,
            email: 'designer@example.com',
            role: Role.DESIGNER,
            isActive: true,
            isBlocked: false,
            tokensInvalidBefore: null,
          },
        };

        return (records[id] as User) ?? null;
      }),
    };

    const sessionsService: Pick<SessionsService, 'getSession'> = {
      getSession: jest.fn().mockResolvedValue({
        userId: adminActorId,
        tokenId: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        PassportModule.register({ defaultStrategy: 'jwt', session: false }),
        JwtModule.register({
          secret: accessSecret,
          signOptions: { expiresIn: '15m' },
        }),
      ],
      controllers: [AdminsController],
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
        { provide: UsersService, useValue: usersService },
        { provide: SessionsService, useValue: sessionsService },
        { provide: AdminsService, useValue: adminsService },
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

    return { app: nestApp, adminsService };
  }

  beforeEach(async () => {
    ({ app } = await createApp());
  });

  afterEach(async () => {
    await app.close();
  });

  describe('access control', () => {
    it('returns 401 when listing users without authentication', async () => {
      await request(app.getHttpServer()).get('/admins/users').expect(401);

      expect(adminsService.listUsers).not.toHaveBeenCalled();
    });

    it('returns 403 when a customer lists users', async () => {
      await request(app.getHttpServer())
        .get('/admins/users')
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.CUSTOMER, customerActorId, 'customer@example.com')}`,
        )
        .expect(403);

      expect(adminsService.listUsers).not.toHaveBeenCalled();
    });

    it('returns 403 when a designer lists users', async () => {
      await request(app.getHttpServer())
        .get('/admins/users')
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.DESIGNER, designerActorId, 'designer@example.com')}`,
        )
        .expect(403);
    });

    it('allows an admin to list users', async () => {
      await request(app.getHttpServer())
        .get('/admins/users')
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .expect(200);

      expect(adminsService.listUsers).toHaveBeenCalled();
    });

    it('allows a super admin to list users', async () => {
      usersService.findById.mockResolvedValueOnce({
        id: adminActorId,
        email: 'super@example.com',
        role: Role.SUPER_ADMIN,
        isActive: true,
        isBlocked: false,
        tokensInvalidBefore: null,
      } as User);

      await request(app.getHttpServer())
        .get('/admins/users')
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, adminActorId, 'super@example.com')}`,
        )
        .expect(200);
    });

    it('returns 403 when a customer attempts to block a user', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/block`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.CUSTOMER, customerActorId, 'customer@example.com')}`,
        )
        .send({ reason: 'test' })
        .expect(403);

      expect(adminsService.blockUser).not.toHaveBeenCalled();
    });

    it('returns 403 when an admin attempts to block their own account', async () => {
      adminsService.blockUser.mockRejectedValueOnce(
        new ForbiddenException('You cannot block your own account'),
      );

      await request(app.getHttpServer())
        .patch(`/admins/users/${adminActorId}/block`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .send({ reason: 'self block' })
        .expect(403);

      expect(adminsService.blockUser).toHaveBeenCalledWith(
        expect.objectContaining({ id: adminActorId }),
        adminActorId,
        'self block',
        expect.any(Object),
      );
    });

    it('returns 403 when blocking a staff account', async () => {
      usersService.findById.mockResolvedValueOnce({
        id: adminActorId,
        email: 'super@example.com',
        role: Role.SUPER_ADMIN,
        isActive: true,
        isBlocked: false,
        tokensInvalidBefore: null,
      } as User);

      adminsService.blockUser.mockRejectedValueOnce(
        new ForbiddenException(
          'Staff accounts cannot be moderated through this endpoint',
        ),
      );

      await request(app.getHttpServer())
        .patch(`/admins/users/${adminActorId}/block`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, adminActorId, 'super@example.com')}`,
        )
        .send({ reason: 'block staff' })
        .expect(403);
    });

    it('allows an admin to block a user', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/block`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .send({ reason: 'Policy violation' })
        .expect(200);

      expect(adminsService.blockUser).toHaveBeenCalledWith(
        expect.objectContaining({ id: adminActorId, role: Role.ADMIN }),
        targetUserId,
        'Policy violation',
        expect.objectContaining({
          ipAddress: expect.anything(),
        }),
      );
    });

    it('allows a super admin to activate a user', async () => {
      usersService.findById.mockResolvedValueOnce({
        id: adminActorId,
        email: 'super@example.com',
        role: Role.SUPER_ADMIN,
        isActive: true,
        isBlocked: false,
        tokensInvalidBefore: null,
      } as User);

      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/activate`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, adminActorId, 'super@example.com')}`,
        )
        .expect(200);

      expect(adminsService.activateUser).toHaveBeenCalledWith(
        expect.objectContaining({ role: Role.SUPER_ADMIN }),
        targetUserId,
        expect.any(Object),
      );
    });
  });

  describe('validation and lookup', () => {
    it('returns an existing user profile', async () => {
      const response = await request(app.getHttpServer())
        .get(`/admins/users/${targetUserId}`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .expect(200);

      expect(response.body.data.id).toBe(targetUserId);
      expect(adminsService.getUser).toHaveBeenCalledWith(targetUserId);
    });

    it('returns 404 when the service reports an unknown user', async () => {
      adminsService.getUser.mockRejectedValueOnce(
        new NotFoundException('User not found'),
      );

      await request(app.getHttpServer())
        .get(`/admins/users/${targetUserId}`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .expect(404);
    });

    it('returns 400 for an invalid user id', async () => {
      await request(app.getHttpServer())
        .get('/admins/users/not-a-uuid')
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .expect(400);

      expect(adminsService.getUser).not.toHaveBeenCalled();
    });

    it('returns 400 for invalid pagination values', async () => {
      await request(app.getHttpServer())
        .get('/admins/users?page=0')
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .expect(400);
    });

    it('rejects unknown body fields on block requests', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/block`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .send({ reason: 'ok', role: Role.ADMIN })
        .expect(400);

      expect(adminsService.blockUser).not.toHaveBeenCalled();
    });

    it('rejects actorId in block request body (actor comes from JWT only)', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/block`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .send({ reason: 'ok', actorId: customerActorId })
        .expect(400);

      expect(adminsService.blockUser).not.toHaveBeenCalled();
    });
  });

  describe('data exposure', () => {
    it('does not expose passwordHash or token invalidation fields in list data', async () => {
      const response = await request(app.getHttpServer())
        .get('/admins/users')
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .expect(200);

      const item = response.body.data.items[0];
      expect(item).not.toHaveProperty('passwordHash');
      expect(item).not.toHaveProperty('tokensInvalidBefore');
      expect(item).not.toHaveProperty('passwordChangedAt');
      expect(item).not.toHaveProperty('providerId');
    });
  });
});
