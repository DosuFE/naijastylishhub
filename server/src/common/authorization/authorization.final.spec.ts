import {
  Controller,
  Get,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';

import { Public } from '../decorators/public.decorator';
import { Roles } from '../decorators/roles.decorator';
import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { Role } from '../enums/role.enum';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { JwtStrategy } from '../../modules/auth/strategies/jwt.strategy';
import { SessionsService } from '../../modules/sessions/sessions.service';
import { User } from '../../modules/users/entities/user.entity';
import { UsersController } from '../../modules/users/users.controller';
import { UsersService } from '../../modules/users/users.service';
import { toUserProfile } from '../../modules/users/utils/to-user-profile.util';
import { AdminsController } from '../../modules/admins/admins.controller';
import { AdminsService } from '../../modules/admins/admins.service';

describe('Final authorization matrix (Phase 2.2.8.7)', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';

  const customerId = '11111111-1111-1111-1111-111111111111';
  const designerId = '22222222-2222-2222-2222-222222222222';
  const adminId = '33333333-3333-3333-3333-333333333333';
  const superAdminId = '44444444-4444-4444-4444-444444444444';

  let app: INestApplication;
  let adminsService: jest.Mocked<Pick<AdminsService, 'listUsers'>>;

  @Controller('authz-final-test')
  class AuthzFinalTestController {
    @Public()
    @Get('public')
    getPublic() {
      return { access: 'public' };
    }

    @Get('authenticated')
    getAuthenticated() {
      return { access: 'authenticated' };
    }

    @Get('admin-only')
    @Roles(Role.ADMIN, Role.SUPER_ADMIN)
    getAdminOnly() {
      return { access: 'admin' };
    }

    @Get('super-only')
    @Roles(Role.SUPER_ADMIN)
    getSuperOnly() {
      return { access: 'super' };
    }
  }

  const userRecords: Record<string, Partial<User>> = {
    [customerId]: {
      id: customerId,
      email: 'customer@example.com',
      role: Role.CUSTOMER,
      isActive: true,
      isBlocked: false,
      tokensInvalidBefore: null,
      firstName: 'Cust',
      lastName: 'Omer',
      provider: AuthProvider.LOCAL,
      phone: null,
      avatarUrl: null,
      isEmailVerified: true,
      isPhoneVerified: false,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    [designerId]: {
      id: designerId,
      email: 'designer@example.com',
      role: Role.DESIGNER,
      isActive: true,
      isBlocked: false,
      tokensInvalidBefore: null,
      firstName: 'Des',
      lastName: 'Igner',
      provider: AuthProvider.LOCAL,
      phone: null,
      avatarUrl: null,
      isEmailVerified: true,
      isPhoneVerified: false,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    [adminId]: {
      id: adminId,
      email: 'admin@example.com',
      role: Role.ADMIN,
      isActive: true,
      isBlocked: false,
      tokensInvalidBefore: null,
      firstName: 'Ad',
      lastName: 'Min',
      provider: AuthProvider.LOCAL,
      phone: null,
      avatarUrl: null,
      isEmailVerified: true,
      isPhoneVerified: false,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    [superAdminId]: {
      id: superAdminId,
      email: 'super@example.com',
      role: Role.SUPER_ADMIN,
      isActive: true,
      isBlocked: false,
      tokensInvalidBefore: null,
      firstName: 'Super',
      lastName: 'Admin',
      provider: AuthProvider.LOCAL,
      phone: null,
      avatarUrl: null,
      isEmailVerified: true,
      isPhoneVerified: false,
      lastLoginAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  const signToken = (sub: string, role: Role, email: string): string =>
    sign(
      {
        sub,
        email,
        role,
        type: 'access',
      },
      accessSecret,
      { algorithm: 'HS256', issuer, audience, expiresIn: '15m' },
    );

  beforeEach(async () => {
    const usersService: Pick<
      UsersService,
      'findById' | 'findByIdOrFail' | 'getProfile'
    > = {
      findById: jest.fn(
        async (id: string) => (userRecords[id] as User) ?? null,
      ),
      findByIdOrFail: jest.fn(async (id: string) => {
        const user = userRecords[id];

        if (!user) {
          throw new Error('User not found');
        }

        return user as User;
      }),
      getProfile: jest.fn(async (id: string) => {
        const user = userRecords[id];

        if (!user) {
          throw new Error('User not found');
        }

        return toUserProfile(user as User);
      }),
    };

    adminsService = {
      listUsers: jest.fn().mockResolvedValue({
        items: [],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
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
      controllers: [
        AuthzFinalTestController,
        UsersController,
        AdminsController,
      ],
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
          useValue: {
            getSession: jest.fn().mockResolvedValue({
              userId: customerId,
              tokenId: '55555555-5555-5555-5555-555555555555',
            }),
          },
        },
        { provide: AdminsService, useValue: adminsService },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  describe('authentication matrix', () => {
    it('returns 401 for unauthenticated protected routes', async () => {
      await request(app.getHttpServer())
        .get('/authz-final-test/authenticated')
        .expect(401);

      await request(app.getHttpServer())
        .get('/authz-final-test/admin-only')
        .expect(401);

      await request(app.getHttpServer()).get('/users/me').expect(401);

      await request(app.getHttpServer()).get('/admins/users').expect(401);
    });

    it.each([
      ['customer', customerId, Role.CUSTOMER, 'customer@example.com'],
      ['designer', designerId, Role.DESIGNER, 'designer@example.com'],
      ['admin', adminId, Role.ADMIN, 'admin@example.com'],
      ['super_admin', superAdminId, Role.SUPER_ADMIN, 'super@example.com'],
    ] as const)(
      'allows authenticated %s on non-RBAC routes',
      async (_label, sub, role, email) => {
        await request(app.getHttpServer())
          .get('/authz-final-test/authenticated')
          .set('Authorization', `Bearer ${signToken(sub, role, email)}`)
          .expect(200)
          .expect({ access: 'authenticated' });

        await request(app.getHttpServer())
          .get('/users/me')
          .set('Authorization', `Bearer ${signToken(sub, role, email)}`)
          .expect(200);
      },
    );

    it('allows unauthenticated public routes', async () => {
      await request(app.getHttpServer())
        .get('/authz-final-test/public')
        .expect(200)
        .expect({ access: 'public' });
    });
  });

  describe('RBAC matrix', () => {
    it.each([
      ['customer', customerId, Role.CUSTOMER, 'customer@example.com'],
      ['designer', designerId, Role.DESIGNER, 'designer@example.com'],
    ] as const)(
      'returns 403 when %s accesses admin routes',
      async (_label, sub, role, email) => {
        await request(app.getHttpServer())
          .get('/admins/users')
          .set('Authorization', `Bearer ${signToken(sub, role, email)}`)
          .expect(403);

        await request(app.getHttpServer())
          .get('/authz-final-test/admin-only')
          .set('Authorization', `Bearer ${signToken(sub, role, email)}`)
          .expect(403);
      },
    );

    it.each([
      ['admin', adminId, Role.ADMIN, 'admin@example.com'],
      ['super_admin', superAdminId, Role.SUPER_ADMIN, 'super@example.com'],
    ] as const)(
      'allows %s on admin routes',
      async (_label, sub, role, email) => {
        await request(app.getHttpServer())
          .get('/admins/users')
          .set('Authorization', `Bearer ${signToken(sub, role, email)}`)
          .expect(200);

        await request(app.getHttpServer())
          .get('/authz-final-test/admin-only')
          .set('Authorization', `Bearer ${signToken(sub, role, email)}`)
          .expect(200);
      },
    );

    it('returns 403 when admin accesses super-admin-only route', async () => {
      await request(app.getHttpServer())
        .get('/authz-final-test/super-only')
        .set(
          'Authorization',
          `Bearer ${signToken(adminId, Role.ADMIN, 'admin@example.com')}`,
        )
        .expect(403);
    });

    it('allows super_admin on super-admin-only route', async () => {
      await request(app.getHttpServer())
        .get('/authz-final-test/super-only')
        .set(
          'Authorization',
          `Bearer ${signToken(superAdminId, Role.SUPER_ADMIN, 'super@example.com')}`,
        )
        .expect(200);
    });
  });
});
