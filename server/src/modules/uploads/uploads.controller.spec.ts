import { ForbiddenException, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test, TestingModule } from '@nestjs/testing';
import { sign } from 'jsonwebtoken';
import request from 'supertest';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Role } from '../../common/enums/role.enum';
import { JwtStrategy } from '../auth/strategies/jwt.strategy';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { UploadsController } from './uploads.controller';
import { UploadsService } from './uploads.service';

describe('UploadsController — delete ownership (Phase 2.2.8.2)', () => {
  const accessSecret = 'access-secret-access-secret-access-se';
  const issuer = 'naijastylehub';
  const audience = 'naijastylehub-client';
  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '22222222-2222-2222-2222-222222222222';

  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let uploadsService: jest.Mocked<Pick<UploadsService, 'removeOwned'>>;

  const activeUser = {
    id: userId,
    email: 'user@example.com',
    role: Role.CUSTOMER,
    isActive: true,
    isBlocked: false,
    tokensInvalidBefore: null,
  } as User;

  const signAccessToken = (): string =>
    sign(
      {
        sub: userId,
        email: activeUser.email,
        role: Role.CUSTOMER,
        type: 'access',
        jti: '33333333-3333-3333-3333-333333333333',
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
    uploadsService = {
      removeOwned: jest.fn().mockResolvedValue(undefined),
    };

    const usersService: Pick<UsersService, 'findById'> = {
      findById: jest.fn().mockResolvedValue(activeUser),
    };

    const sessionsService: Pick<SessionsService, 'getSession'> = {
      getSession: jest.fn().mockResolvedValue({
        userId,
        tokenId: '33333333-3333-3333-3333-333333333333',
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
      controllers: [UploadsController],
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
        { provide: UploadsService, useValue: uploadsService },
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

    return { app: nestApp, uploadsService };
  }

  beforeEach(async () => {
    ({ app } = await createApp());
  });

  afterEach(async () => {
    await app.close();
  });

  it('returns 401 when deleting without authentication', async () => {
    await request(app.getHttpServer())
      .delete('/uploads')
      .send({ publicId: `users/${userId}/file.webp` })
      .expect(401);

    expect(uploadsService.removeOwned).not.toHaveBeenCalled();
  });

  it('delegates deletion to the service with the authenticated user id', async () => {
    const publicId = `users/${userId}/1723890000-ab12cd34.webp`;

    await request(app.getHttpServer())
      .delete('/uploads')
      .set('Authorization', `Bearer ${signAccessToken()}`)
      .send({ publicId })
      .expect(200)
      .expect({ message: 'Asset removed', data: null });

    expect(uploadsService.removeOwned).toHaveBeenCalledWith(userId, publicId);
  });

  it('returns 403 when the service rejects cross-user deletion', async () => {
    uploadsService.removeOwned.mockRejectedValueOnce(
      new ForbiddenException('You do not have permission to delete this asset'),
    );

    await request(app.getHttpServer())
      .delete('/uploads')
      .set('Authorization', `Bearer ${signAccessToken()}`)
      .send({ publicId: `users/${otherUserId}/1723890000-ab12cd34.webp` })
      .expect(403);
  });

  it('returns 400 for malformed publicId rejected by ValidationPipe', async () => {
    await request(app.getHttpServer())
      .delete('/uploads')
      .set('Authorization', `Bearer ${signAccessToken()}`)
      .send({ publicId: 'invalid path!' })
      .expect(400);

    expect(uploadsService.removeOwned).not.toHaveBeenCalled();
  });
});
