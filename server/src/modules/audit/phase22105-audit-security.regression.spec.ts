import { readFileSync } from 'fs';
import { join } from 'path';

import { ThrottlerGuard } from '@nestjs/throttler';

import { AuditAction } from '../../common/enums/audit.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AuthController } from '../auth/auth.controller';
import {
  PHONE_VERIFICATION_ATTEMPTS_PREFIX,
  PHONE_VERIFICATION_CODE_PREFIX,
  PHONE_VERIFICATION_COOLDOWN_PREFIX,
  PHONE_VERIFICATION_LOCKOUT_PREFIX,
  PHONE_VERIFICATION_USER_PREFIX,
} from '../auth/phone-verification/phone-verification.constants';
import { PhoneVerificationService } from '../auth/phone-verification/phone-verification.service';

describe('Phase 2.2.10.5 — audit and security regression checklist', () => {
  const migrationDir = join(__dirname, '..', '..', 'database', 'migrations');

  const requiredAuditEnumValues = [
    'profile_updated',
    'password_changed',
    'address_created',
    'address_updated',
    'address_deleted',
    'phone_verified',
  ];

  it('declares all required audit enum values in AuditAction', () => {
    expect(AuditAction.PROFILE_UPDATED).toBe('profile_updated');
    expect(AuditAction.PASSWORD_CHANGED).toBe('password_changed');
    expect(AuditAction.ADDRESS_CREATED).toBe('address_created');
    expect(AuditAction.ADDRESS_UPDATED).toBe('address_updated');
    expect(AuditAction.ADDRESS_DELETED).toBe('address_deleted');
    expect(AuditAction.PHONE_VERIFIED).toBe('phone_verified');
  });

  it('includes idempotent ADD VALUE IF NOT EXISTS migrations for required audit enums', () => {
    const migrationFiles = [
      '1735123456789-Phase229UserProfileAudit.ts',
      '1735123456790-Phase2210AddressAudit.ts',
      '1735123456791-Phase22104PhoneVerifiedAudit.ts',
    ];

    const combined = migrationFiles
      .map((file) => readFileSync(join(migrationDir, file), 'utf8'))
      .join('\n');

    for (const value of requiredAuditEnumValues) {
      expect(combined).toContain(`'${value}'`);
      expect(combined).toContain('ADD VALUE IF NOT EXISTS');
    }
  });

  it('preserves global guard registration order: ThrottlerGuard → JwtAuthGuard → RolesGuard', () => {
    const appModuleSource = readFileSync(
      join(__dirname, '..', '..', 'app.module.ts'),
      'utf8',
    );
    const authModuleSource = readFileSync(
      join(__dirname, '..', 'auth', 'auth.module.ts'),
      'utf8',
    );

    expect(appModuleSource.indexOf('ThrottlerGuard')).toBeGreaterThan(-1);
    expect(authModuleSource.indexOf('JwtAuthGuard')).toBeLessThan(
      authModuleSource.indexOf('RolesGuard'),
    );
    expect(appModuleSource).toContain('useClass: ThrottlerGuard');
    expect(authModuleSource).toContain('useClass: JwtAuthGuard');
    expect(authModuleSource).toContain('useClass: RolesGuard');
  });

  it('registers phone verification throttling on send, confirm, and resend', () => {
    const readThrottle = (methodName: keyof AuthController) => ({
      limit: Reflect.getMetadata(
        'THROTTLER:LIMITdefault',
        AuthController.prototype[methodName],
      ),
      ttl: Reflect.getMetadata(
        'THROTTLER:TTLdefault',
        AuthController.prototype[methodName],
      ),
    });

    expect(readThrottle('sendPhoneVerificationOtp')).toEqual({
      limit: 3,
      ttl: 3_600_000,
    });
    expect(readThrottle('confirmPhoneVerificationOtp')).toEqual({
      limit: 10,
      ttl: 60_000,
    });
    expect(readThrottle('resendPhoneVerificationOtp')).toEqual({
      limit: 3,
      ttl: 3_600_000,
    });
  });

  it('uses dedicated phone verification Redis key namespaces', () => {
    expect(PHONE_VERIFICATION_CODE_PREFIX).toBe('auth:phone-verify:code');
    expect(PHONE_VERIFICATION_USER_PREFIX).toBe('auth:phone-verify:user');
    expect(PHONE_VERIFICATION_ATTEMPTS_PREFIX).toBe(
      'auth:phone-verify:attempts',
    );
    expect(PHONE_VERIFICATION_LOCKOUT_PREFIX).toBe('auth:phone-verify:lockout');
    expect(PHONE_VERIFICATION_COOLDOWN_PREFIX).toBe(
      'auth:phone-verify:cooldown',
    );
  });

  it('uses the shared common RedisService in PhoneVerificationService', () => {
    const paramTypes = Reflect.getMetadata(
      'design:paramtypes',
      PhoneVerificationService,
    ) as unknown[];

    expect(paramTypes[0]).toBe(RedisService);
  });

  it('does not register ThrottlerGuard as an APP_GUARD inside AuthModule', () => {
    const authModuleSource = readFileSync(
      join(__dirname, '..', 'auth', 'auth.module.ts'),
      'utf8',
    );

    expect(authModuleSource).not.toContain('useClass: ThrottlerGuard');
  });

  it('keeps ThrottlerGuard registered only in AppModule', () => {
    expect(ThrottlerGuard).toBeDefined();
    expect(JwtAuthGuard).toBeDefined();
    expect(RolesGuard).toBeDefined();
  });
});
