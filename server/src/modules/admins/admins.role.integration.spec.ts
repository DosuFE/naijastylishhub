import {
  BadRequestException,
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

describe('Admin Role Management API (Phase 2.2.8.4)', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';

  const superAdminActorId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const adminActorId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  const customerActorId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  const designerActorId = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
  const targetUserId = '11111111-1111-1111-1111-111111111111';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let adminsService: jest.Mocked<Pick<AdminsService, 'updateUserRole'>>;
  let usersService: jest.Mocked<Pick<UsersService, 'findById'>>;

  const updatedSummary: AdminUserSummary = {
    id: targetUserId,
    firstName: 'Ada',
    lastName: 'Okafor',
    fullName: 'Ada Okafor',
    email: 'ada@example.com',
    phone: null,
    role: Role.ADMIN,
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
    sign({ sub, email, role, type: 'access' }, accessSecret, {
      algorithm: 'HS256',
      issuer,
      audience,
      expiresIn: '15m',
    });

  async function createApp() {
    adminsService = {
      updateUserRole: jest.fn().mockResolvedValue(updatedSummary),
    };

    usersService = {
      findById: jest.fn().mockImplementation(async (id: string) => {
        const records: Record<string, Partial<User>> = {
          [superAdminActorId]: {
            id: superAdminActorId,
            email: 'super@example.com',
            role: Role.SUPER_ADMIN,
            isActive: true,
            isBlocked: false,
            tokensInvalidBefore: null,
          },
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
        {
          provide: SessionsService,
          useValue: { getSession: jest.fn() },
        },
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

    return { app: nestApp };
  }

  beforeEach(async () => {
    ({ app } = await createApp());
  });

  afterEach(async () => {
    await app.close();
  });

  describe('authorization', () => {
    it('returns 401 without authentication', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .send({ role: Role.ADMIN })
        .expect(401);
    });

    it('returns 403 for customers', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.CUSTOMER, customerActorId, 'customer@example.com')}`,
        )
        .send({ role: Role.ADMIN })
        .expect(403);

      expect(adminsService.updateUserRole).not.toHaveBeenCalled();
    });

    it('returns 403 for designers', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.DESIGNER, designerActorId, 'designer@example.com')}`,
        )
        .send({ role: Role.ADMIN })
        .expect(403);
    });

    it('returns 403 for admins', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.ADMIN, adminActorId, 'admin@example.com')}`,
        )
        .send({ role: Role.ADMIN })
        .expect(403);
    });

    it('allows super admins', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, superAdminActorId, 'super@example.com')}`,
        )
        .send({ role: Role.ADMIN })
        .expect(200);

      expect(adminsService.updateUserRole).toHaveBeenCalledWith(
        expect.objectContaining({
          id: superAdminActorId,
          role: Role.SUPER_ADMIN,
        }),
        targetUserId,
        Role.ADMIN,
        expect.any(Object),
      );
    });
  });

  describe('validation and lookup', () => {
    it('returns 400 for an invalid role value', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, superAdminActorId, 'super@example.com')}`,
        )
        .send({ role: 'super_admin' })
        .expect(400);

      expect(adminsService.updateUserRole).not.toHaveBeenCalled();
    });

    it('returns 400 for unknown body fields', async () => {
      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, superAdminActorId, 'super@example.com')}`,
        )
        .send({ role: Role.ADMIN, actorId: superAdminActorId })
        .expect(400);
    });

    it('returns 400 for invalid target UUID', async () => {
      await request(app.getHttpServer())
        .patch('/admins/users/not-a-uuid/role')
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, superAdminActorId, 'super@example.com')}`,
        )
        .send({ role: Role.ADMIN })
        .expect(400);
    });

    it('returns 404 when the target user does not exist', async () => {
      adminsService.updateUserRole.mockRejectedValueOnce(
        new NotFoundException('User not found'),
      );

      await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, superAdminActorId, 'super@example.com')}`,
        )
        .send({ role: Role.ADMIN })
        .expect(404);
    });
  });

  describe('data exposure', () => {
    it('returns a safe admin summary without secrets', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/admins/users/${targetUserId}/role`)
        .set(
          'Authorization',
          `Bearer ${signAccessToken(Role.SUPER_ADMIN, superAdminActorId, 'super@example.com')}`,
        )
        .send({ role: Role.ADMIN })
        .expect(200);

      expect(response.body.data.role).toBe(Role.ADMIN);
      expect(response.body.data).not.toHaveProperty('passwordHash');
      expect(response.body.data).not.toHaveProperty('tokensInvalidBefore');
    });
  });
});
