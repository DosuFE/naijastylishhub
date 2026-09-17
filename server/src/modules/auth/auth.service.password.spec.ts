jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn(),
}));

import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';

import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AuditLogService } from '../audit/audit-log.service';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification/email-verification.service';
import { PasswordResetService } from './password-reset/password-reset.service';
import { LoginAttemptService } from './login-attempt/login-attempt.service';

const emailVerificationServiceMock = {
  issueVerificationEmail: jest.fn().mockResolvedValue(undefined),
  verifyEmail: jest.fn(),
  resendVerificationEmail: jest.fn(),
};

const passwordResetServiceMock = {
  requestPasswordReset: jest.fn(),
  consumeResetToken: jest.fn(),
};

const loginAttemptServiceMock = {
  normalizeEmail: jest.fn((email: string) => email.trim().toLowerCase()),
  assertLoginAllowed: jest.fn().mockResolvedValue(undefined),
  recordFailedAttempt: jest.fn().mockResolvedValue(undefined),
  clearLoginAttempts: jest.fn().mockResolvedValue(undefined),
};

const mockedBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

describe('AuthService — password change (Phase 2.2.7.6)', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let sessionsService: jest.Mocked<SessionsService>;
  let auditLogService: jest.Mocked<
    Pick<AuditLogService, 'recordAfterMutation' | 'recordPasswordChanged'>
  >;

  const userId = '11111111-1111-1111-1111-111111111111';
  const currentPassword = 'OldPassword123!';
  const newPassword = 'NewPassword456!';

  const actor: AuthenticatedUser = {
    id: userId,
    email: 'test@example.com',
    role: Role.CUSTOMER,
  };

  const localUser = {
    id: userId,
    email: 'test@example.com',
    passwordHash: 'old-hash',
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    isEmailVerified: true,
    isActive: true,
    isBlocked: false,
  } as User;

  const oauthUser = {
    ...localUser,
    passwordHash: null,
    provider: AuthProvider.GOOGLE,
  } as User;

  beforeEach(async () => {
    mockedBcrypt.compare.mockImplementation(async (plain, hash) => {
      if (plain === currentPassword && hash === 'old-hash') {
        return true;
      }

      if (plain === newPassword && hash === 'new-hash') {
        return true;
      }

      return false;
    });
    mockedBcrypt.hash.mockResolvedValue('new-hash' as never);

    usersService = {
      findByIdWithPassword: jest.fn(),
      updatePassword: jest.fn().mockResolvedValue(undefined),
      invalidateTokensBefore: jest.fn().mockResolvedValue(undefined),
      findByEmailWithPassword: jest.fn(),
    } as unknown as jest.Mocked<UsersService>;

    sessionsService = {
      revokeAllSessions: jest.fn().mockResolvedValue(2),
    } as unknown as jest.Mocked<SessionsService>;

    auditLogService = {
      recordAfterMutation: jest.fn(async (write) => write()),
      recordPasswordChanged: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: {} },
        {
          provide: ConfigService,
          useValue: { get: jest.fn(), getOrThrow: jest.fn() },
        },
        { provide: SessionsService, useValue: sessionsService },
        { provide: AuditLogService, useValue: auditLogService },
        {
          provide: EmailVerificationService,
          useValue: emailVerificationServiceMock,
        },
        {
          provide: PasswordResetService,
          useValue: passwordResetServiceMock,
        },
        {
          provide: LoginAttemptService,
          useValue: loginAttemptServiceMock,
        },
      ],
    }).compile();

    authService = module.get(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('changes the password, hashes it, and revokes all credentials', async () => {
    usersService.findByIdWithPassword.mockResolvedValue(localUser);

    await authService.changePassword(actor, currentPassword, newPassword);

    expect(mockedBcrypt.hash).toHaveBeenCalledWith(newPassword, 12);
    expect(usersService.updatePassword).toHaveBeenCalledWith(
      userId,
      'new-hash',
    );
    expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(userId);
    expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
      userId,
      expect.any(Date),
    );
    expect(auditLogService.recordPasswordChanged).toHaveBeenCalledWith(
      expect.objectContaining({ actor }),
    );
  });

  it('allows sign-in with the new password after a successful change', async () => {
    usersService.findByIdWithPassword.mockResolvedValue(localUser);
    usersService.findByEmailWithPassword.mockResolvedValue({
      ...localUser,
      passwordHash: 'new-hash',
    } as User);

    await authService.changePassword(actor, currentPassword, newPassword);

    await expect(
      authService.validateCredentials(localUser.email!, newPassword),
    ).resolves.toMatchObject({ id: userId });
  });

  it('rejects sign-in with the old password after a successful change', async () => {
    usersService.findByIdWithPassword.mockResolvedValue(localUser);
    usersService.findByEmailWithPassword.mockResolvedValue({
      ...localUser,
      passwordHash: 'new-hash',
    } as User);

    await authService.changePassword(actor, currentPassword, newPassword);

    await expect(
      authService.validateCredentials(localUser.email!, currentPassword),
    ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
  });

  it('rejects an incorrect current password without updating the hash', async () => {
    usersService.findByIdWithPassword.mockResolvedValue(localUser);

    await expect(
      authService.changePassword(actor, 'WrongPassword123!', newPassword),
    ).rejects.toThrow(
      new UnauthorizedException('Current password is incorrect'),
    );

    expect(usersService.updatePassword).not.toHaveBeenCalled();
    expect(sessionsService.revokeAllSessions).not.toHaveBeenCalled();
    expect(auditLogService.recordPasswordChanged).not.toHaveBeenCalled();
  });

  it('rejects a new password that matches the current password', async () => {
    usersService.findByIdWithPassword.mockResolvedValue(localUser);

    await expect(
      authService.changePassword(actor, currentPassword, currentPassword),
    ).rejects.toThrow(
      new BadRequestException(
        'New password must be different from your current password',
      ),
    );

    expect(usersService.updatePassword).not.toHaveBeenCalled();
  });

  it('rejects password change for blocked accounts', async () => {
    usersService.findByIdWithPassword.mockResolvedValue({
      ...localUser,
      isBlocked: true,
    } as User);

    await expect(
      authService.changePassword(actor, currentPassword, newPassword),
    ).rejects.toThrow(UnauthorizedException);

    expect(usersService.updatePassword).not.toHaveBeenCalled();
  });

  it('rejects password change for inactive accounts', async () => {
    usersService.findByIdWithPassword.mockResolvedValue({
      ...localUser,
      isActive: false,
    } as User);

    await expect(
      authService.changePassword(actor, currentPassword, newPassword),
    ).rejects.toThrow(UnauthorizedException);

    expect(usersService.updatePassword).not.toHaveBeenCalled();
  });

  it('rejects password change for OAuth-only accounts', async () => {
    usersService.findByIdWithPassword.mockResolvedValue(oauthUser);

    await expect(
      authService.changePassword(actor, currentPassword, newPassword),
    ).rejects.toThrow(BadRequestException);

    expect(usersService.updatePassword).not.toHaveBeenCalled();
  });

  it('does not return password material from changePassword', async () => {
    usersService.findByIdWithPassword.mockResolvedValue(localUser);

    await expect(
      authService.changePassword(actor, currentPassword, newPassword),
    ).resolves.toBeUndefined();
  });
});
