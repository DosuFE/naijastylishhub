import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import type { StringValue } from 'ms';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuditModule } from '../audit/audit.module';
import { UsersModule } from '../users/users.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SessionsModule } from '../sessions/sessions.module';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification/email-verification.service';
import { PhoneVerificationModule } from './phone-verification/phone-verification.module';
import { PasswordResetService } from './password-reset/password-reset.service';
import { LoginAttemptService } from './login-attempt/login-attempt.service';

import { JwtStrategy } from './strategies/jwt.strategy';
import { DevOnlyGuard } from './guards/dev-only.guard';
import {
  FacebookOAuthConfiguredGuard,
  GoogleOAuthConfiguredGuard,
} from './guards/oauth-provider-configured.guard';
import { buildOAuthProviders } from './oauth.providers';

@Module({
  imports: [
    ConfigModule,
    AuditModule,
    UsersModule,
    SessionsModule,
    NotificationsModule,
    PhoneVerificationModule,
    PassportModule.register({ defaultStrategy: 'jwt', session: false }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('jwt.accessSecret'),
        signOptions: {
          expiresIn: config.get<string>(
            'jwt.accessExpiresIn',
            '15m',
          ) as StringValue,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    EmailVerificationService,
    PasswordResetService,
    LoginAttemptService,
    DevOnlyGuard,
    GoogleOAuthConfiguredGuard,
    FacebookOAuthConfiguredGuard,
    JwtStrategy,
    ...buildOAuthProviders(),
    // Global guards in this module run after ThrottlerGuard (AppModule).
    // Registration order within AuthModule: JwtAuthGuard, then RolesGuard.
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
  exports: [AuthService, JwtModule, PassportModule],
})
export class AuthModule {}
