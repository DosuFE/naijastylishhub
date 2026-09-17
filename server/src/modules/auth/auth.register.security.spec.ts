import { ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

import { Role } from '../../common/enums/role.enum';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailPreviewStore } from '../notifications/email-preview.store';
import { SmsPreviewStore } from '../notifications/sms-preview.store';
import { ConfigService } from '@nestjs/config';
import { PhoneVerificationService } from './phone-verification/phone-verification.service';

describe('Auth registration — role injection (Phase 2.2.8.7)', () => {
  let app: Awaited<ReturnType<typeof createApp>>['app'];
  let authService: jest.Mocked<Pick<AuthService, 'register'>>;

  const validRegistration = {
    firstName: 'Chidinma',
    lastName: 'Okafor',
    email: 'chidinma@example.com',
    password: 'Ankara2026!',
  };

  async function createApp() {
    authService = {
      register: jest.fn().mockResolvedValue({
        id: '11111111-1111-1111-1111-111111111111',
        firstName: validRegistration.firstName,
        lastName: validRegistration.lastName,
        email: validRegistration.email,
        role: Role.CUSTOMER,
        isEmailVerified: false,
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        {
          provide: EmailPreviewStore,
          useValue: { get: jest.fn(), set: jest.fn() },
        },
        {
          provide: SmsPreviewStore,
          useValue: { getPreview: jest.fn(), clear: jest.fn() },
        },
        {
          provide: PhoneVerificationService,
          useValue: {},
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
            getOrThrow: jest.fn().mockReturnValue('development'),
          },
        },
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

  it('rejects registration body containing role=admin via ValidationPipe', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ ...validRegistration, role: Role.ADMIN })
      .expect(400);

    expect(authService.register).not.toHaveBeenCalled();
  });

  it('rejects registration body containing role=super_admin via ValidationPipe', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ ...validRegistration, role: Role.SUPER_ADMIN })
      .expect(400);

    expect(authService.register).not.toHaveBeenCalled();
  });

  it('accepts valid registration without a role field', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send(validRegistration)
      .expect(201);

    expect(authService.register).toHaveBeenCalled();
    expect(response.body.data.role).toBe(Role.CUSTOMER);
    expect(response.body.data).not.toHaveProperty('passwordHash');
  });
});
