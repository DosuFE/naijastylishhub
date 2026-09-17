import { ConfigService } from '@nestjs/config';
import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';

import { Public } from '../decorators/public.decorator';
import { Roles } from '../decorators/roles.decorator';
import { Role } from '../enums/role.enum';
import { JwtStrategy } from '../../modules/auth/strategies/jwt.strategy';
import { SessionsService } from '../../modules/sessions/sessions.service';
import { User } from '../../modules/users/entities/user.entity';
import { UsersService } from '../../modules/users/users.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

/**
 * Proves global guard order: JwtAuthGuard runs before RolesGuard.
 * Unauthenticated callers receive 401 (JWT), not 403 (roles).
 */
describe('Global guard order — JwtAuthGuard before RolesGuard (Phase 2.2.8.1)', () => {
  let app: INestApplication;

  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';

  const customerRecord = {
    id: userId,
    email: 'customer@example.com',
    role: Role.CUSTOMER,
    isActive: true,
    isBlocked: false,
    tokensInvalidBefore: null,
  } as User;

  const adminRecord = {
    ...customerRecord,
    role: Role.ADMIN,
    email: 'admin@example.com',
  } as User;

  @Controller('rbac-order-test')
  class RbacOrderTestController {
    @Public()
    @Get('public')
    getPublic() {
      return { access: 'public' };
    }

    @Get('authenticated')
    getAuthenticated() {
      return { access: 'authenticated' };
    }

    @Get('admin')
    @Roles(Role.ADMIN)
    getAdmin() {
      return { access: 'admin' };
    }
  }

  const signAccessToken = (role: Role, email: string): string =>
    sign(
      {
        sub: userId,
        email,
        role,
        type: 'access',
        jti: '22222222-2222-2222-2222-222222222222',
      },
      accessSecret,
      {
        algorithm: 'HS256',
        issuer,
        audience,
        expiresIn: '15m',
      },
    );

  beforeEach(async () => {
    const usersService: Pick<UsersService, 'findById'> = {
      findById: jest.fn(async (id: string) => {
        if (id !== userId) {
          return null;
        }

        return customerRecord;
      }),
    };

    const sessionsService: Pick<SessionsService, 'getSession'> = {
      getSession: jest.fn().mockResolvedValue({
        userId,
        tokenId: '22222222-2222-2222-2222-222222222222',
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
      controllers: [RbacOrderTestController],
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
        {
          provide: APP_GUARD,
          useClass: JwtAuthGuard,
        },
        {
          provide: APP_GUARD,
          useClass: RolesGuard,
        },
      ],
    }).compile();

    app = module.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns 401 for unauthenticated access to a @Roles route (JWT rejects first)', async () => {
    const response = await request(app.getHttpServer())
      .get('/rbac-order-test/admin')
      .expect(401);

    expect(response.body.message).not.toBe('Authentication required');
    expect(response.body.message).not.toBe(
      'You do not have permission to perform this action',
    );
  });

  it('returns 401 for unauthenticated access to a protected route without @Roles', async () => {
    await request(app.getHttpServer())
      .get('/rbac-order-test/authenticated')
      .expect(401);
  });

  it('allows unauthenticated access to @Public routes', async () => {
    await request(app.getHttpServer())
      .get('/rbac-order-test/public')
      .expect(200)
      .expect({ access: 'public' });
  });

  it('returns 403 when authenticated user lacks the required role', async () => {
    const token = signAccessToken(Role.CUSTOMER, customerRecord.email!);

    const response = await request(app.getHttpServer())
      .get('/rbac-order-test/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);

    expect(response.body.message).toBe(
      'You do not have permission to perform this action',
    );
  });

  it('allows access when authenticated user has the required role', async () => {
    (app.get(UsersService).findById as jest.Mock).mockResolvedValue(
      adminRecord,
    );

    const token = signAccessToken(Role.ADMIN, adminRecord.email!);

    await request(app.getHttpServer())
      .get('/rbac-order-test/admin')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect({ access: 'admin' });
  });

  it('allows authenticated access to routes without @Roles metadata', async () => {
    const token = signAccessToken(Role.CUSTOMER, customerRecord.email!);

    await request(app.getHttpServer())
      .get('/rbac-order-test/authenticated')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect({ access: 'authenticated' });
  });
});
