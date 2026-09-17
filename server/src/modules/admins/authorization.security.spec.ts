import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AdminsService } from './admins.service';
import { AuditLogService } from '../audit/audit-log.service';

/**
 * Authorization hardening regressions with the real AdminsService wiring.
 * Complements HTTP integration specs that mock the service layer.
 */
describe('Authorization hardening — AdminsService (Phase 2.2.8.6)', () => {
  let service: AdminsService;

  const adminActor: AuthenticatedUser = {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    email: 'admin@example.com',
    role: Role.ADMIN,
  };

  const superAdminActor: AuthenticatedUser = {
    id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    email: 'super@example.com',
    role: Role.SUPER_ADMIN,
  };

  const customerId = '11111111-1111-1111-1111-111111111111';
  const staffId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

  const customerUser = {
    id: customerId,
    role: Role.CUSTOMER,
    isActive: true,
    isBlocked: false,
    blockedReason: null,
  } as User;

  const staffUser = {
    id: staffId,
    role: Role.ADMIN,
    isActive: true,
    isBlocked: false,
    blockedReason: null,
  } as User;

  let usersService: jest.Mocked<
    Pick<
      UsersService,
      | 'findByIdOrFail'
      | 'blockUser'
      | 'activateUser'
      | 'invalidateTokensBefore'
      | 'updateRole'
    >
  >;
  let auditLogService: jest.Mocked<
    Pick<
      AuditLogService,
      | 'recordAfterMutation'
      | 'recordUserBlocked'
      | 'recordUserUnblocked'
      | 'recordRoleChanged'
    >
  >;

  beforeEach(async () => {
    usersService = {
      findByIdOrFail: jest.fn(),
      blockUser: jest.fn(),
      activateUser: jest.fn(),
      invalidateTokensBefore: jest.fn(),
      updateRole: jest.fn(),
    };

    auditLogService = {
      recordAfterMutation: jest.fn((write) => write()),
      recordUserBlocked: jest.fn(),
      recordUserUnblocked: jest.fn(),
      recordRoleChanged: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminsService,
        { provide: UsersService, useValue: usersService },
        {
          provide: SessionsService,
          useValue: { revokeAllSessions: jest.fn().mockResolvedValue(1) },
        },
        { provide: AuditLogService, useValue: auditLogService },
      ],
    }).compile();

    service = module.get(AdminsService);
  });

  it('prevents admin self-block before any mutation or audit', async () => {
    await expect(
      service.blockUser(adminActor, adminActor.id, 'lockout'),
    ).rejects.toThrow(
      new ForbiddenException('You cannot block your own account'),
    );

    expect(usersService.blockUser).not.toHaveBeenCalled();
    expect(auditLogService.recordUserBlocked).not.toHaveBeenCalled();
  });

  it('prevents moderating staff accounts', async () => {
    usersService.findByIdOrFail.mockResolvedValue(staffUser);

    await expect(
      service.blockUser(superAdminActor, staffId, 'test'),
    ).rejects.toThrow(
      new ForbiddenException(
        'Staff accounts cannot be moderated through this endpoint',
      ),
    );

    expect(usersService.blockUser).not.toHaveBeenCalled();
  });

  it('prevents super admin self role change', async () => {
    await expect(
      service.updateUserRole(superAdminActor, superAdminActor.id, Role.ADMIN),
    ).rejects.toThrow(
      new ForbiddenException('You cannot change your own role'),
    );

    expect(usersService.updateRole).not.toHaveBeenCalled();
  });

  it('allows super admin to block a customer and records audit with JWT actor', async () => {
    usersService.findByIdOrFail.mockResolvedValue(customerUser);
    usersService.blockUser.mockResolvedValue({
      ...customerUser,
      isBlocked: true,
      blockedReason: 'abuse',
    } as User);

    await service.blockUser(superAdminActor, customerId, 'abuse');

    expect(auditLogService.recordUserBlocked).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: superAdminActor,
        targetId: customerId,
      }),
    );
  });
});
