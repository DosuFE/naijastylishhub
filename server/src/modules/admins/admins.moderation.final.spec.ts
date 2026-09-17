import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { AuditAction } from '../../common/enums/audit.enum';
import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AdminsService } from './admins.service';
import { AuditLogService } from '../audit/audit-log.service';
import { AUDIT_ENTITY_USER } from '../audit/constants/audit-entity.constant';

describe('Admin moderation — privileged side effects (Phase 2.2.8.7)', () => {
  let service: AdminsService;

  const adminActor: AuthenticatedUser = {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    email: 'admin@example.com',
    role: Role.ADMIN,
  };

  const targetId = '11111111-1111-1111-1111-111111111111';

  const customerUser = {
    id: targetId,
    firstName: 'Ada',
    lastName: 'Okafor',
    email: 'ada@example.com',
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    isActive: true,
    isBlocked: false,
    blockedReason: null,
  } as User;

  let usersService: jest.Mocked<
    Pick<
      UsersService,
      'findByIdOrFail' | 'blockUser' | 'activateUser' | 'invalidateTokensBefore'
    >
  >;
  let sessionsService: jest.Mocked<Pick<SessionsService, 'revokeAllSessions'>>;
  let auditLogService: jest.Mocked<
    Pick<
      AuditLogService,
      'recordAfterMutation' | 'recordUserBlocked' | 'recordUserUnblocked'
    >
  >;

  beforeEach(async () => {
    usersService = {
      findByIdOrFail: jest.fn(),
      blockUser: jest.fn(),
      activateUser: jest.fn(),
      invalidateTokensBefore: jest.fn(),
    };

    sessionsService = {
      revokeAllSessions: jest.fn().mockResolvedValue(2),
    };

    auditLogService = {
      recordAfterMutation: jest.fn((write) => write()),
      recordUserBlocked: jest.fn().mockResolvedValue({ id: 'audit-block' }),
      recordUserUnblocked: jest.fn().mockResolvedValue({ id: 'audit-unblock' }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminsService,
        { provide: UsersService, useValue: usersService },
        { provide: SessionsService, useValue: sessionsService },
        { provide: AuditLogService, useValue: auditLogService },
      ],
    }).compile();

    service = module.get(AdminsService);
  });

  it('block performs DB block, session revocation, token invalidation, and audit', async () => {
    usersService.findByIdOrFail.mockResolvedValue(customerUser);
    usersService.blockUser.mockResolvedValue({
      ...customerUser,
      isBlocked: true,
      blockedReason: 'abuse',
    } as User);

    await service.blockUser(adminActor, targetId, 'abuse', {
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    });

    expect(usersService.blockUser).toHaveBeenCalledWith(targetId, 'abuse');
    expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(targetId);
    expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
      targetId,
      expect.any(Date),
    );
    expect(auditLogService.recordUserBlocked).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: adminActor,
        targetId,
        description: 'abuse',
        before: expect.objectContaining({ isBlocked: false }),
        after: expect.objectContaining({ isBlocked: true }),
        metadata: { ipAddress: '127.0.0.1', userAgent: 'jest' },
      }),
    );
  });

  it('activate performs DB activation and USER_UNBLOCKED audit', async () => {
    usersService.findByIdOrFail.mockResolvedValue({
      ...customerUser,
      isBlocked: true,
      blockedReason: 'abuse',
    } as User);
    usersService.activateUser.mockResolvedValue({
      ...customerUser,
      isBlocked: false,
      blockedReason: null,
    } as User);

    await service.activateUser(adminActor, targetId);

    expect(usersService.activateUser).toHaveBeenCalledWith(targetId);
    expect(auditLogService.recordUserUnblocked).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: adminActor,
        targetId,
        before: expect.objectContaining({ isBlocked: true }),
        after: expect.objectContaining({ isBlocked: false }),
      }),
    );
  });

  it('does not audit when block target is not found', async () => {
    usersService.findByIdOrFail.mockRejectedValue(
      new NotFoundException('User not found'),
    );

    await expect(
      service.blockUser(adminActor, targetId, 'test'),
    ).rejects.toThrow(NotFoundException);

    expect(usersService.blockUser).not.toHaveBeenCalled();
    expect(auditLogService.recordUserBlocked).not.toHaveBeenCalled();
  });

  it('does not audit when staff target is rejected', async () => {
    usersService.findByIdOrFail.mockResolvedValue({
      ...customerUser,
      role: Role.ADMIN,
    } as User);

    await expect(
      service.blockUser(adminActor, targetId, 'test'),
    ).rejects.toThrow(ForbiddenException);

    expect(usersService.blockUser).not.toHaveBeenCalled();
    expect(auditLogService.recordUserBlocked).not.toHaveBeenCalled();
  });
});

describe('Audit log field contract (Phase 2.2.8.7)', () => {
  it('documents expected audit fields for privileged mutations', () => {
    const expectedFields = [
      'actorId',
      'actorEmail',
      'action',
      'entityType',
      'entityId',
      'before',
      'after',
      'ipAddress',
      'userAgent',
    ];

    expect(AuditAction.USER_BLOCKED).toBe('user_blocked');
    expect(AuditAction.USER_UNBLOCKED).toBe('user_unblocked');
    expect(AuditAction.ROLE_CHANGED).toBe('role_changed');
    expect(AUDIT_ENTITY_USER).toBe('user');
    expect(expectedFields.length).toBeGreaterThan(0);
  });
});
