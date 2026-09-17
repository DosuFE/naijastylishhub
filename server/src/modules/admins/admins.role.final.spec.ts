import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { SessionsService } from '../sessions/sessions.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AdminsService } from './admins.service';
import { AuditLogService } from '../audit/audit-log.service';
import type { AssignableRole } from './constants/assignable-roles.constant';

describe('Role management — transition matrix (Phase 2.2.8.7)', () => {
  let service: AdminsService;

  const superAdminActor: AuthenticatedUser = {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    email: 'super@example.com',
    role: Role.SUPER_ADMIN,
  };

  const targetId = '11111111-1111-1111-1111-111111111111';

  let usersService: jest.Mocked<
    Pick<
      UsersService,
      'findByIdOrFail' | 'updateRole' | 'invalidateTokensBefore'
    >
  >;
  let sessionsService: jest.Mocked<Pick<SessionsService, 'revokeAllSessions'>>;
  let auditLogService: jest.Mocked<
    Pick<AuditLogService, 'recordAfterMutation' | 'recordRoleChanged'>
  >;

  const baseUser = (role: Role): User =>
    ({
      id: targetId,
      role,
      isActive: true,
      isBlocked: false,
      blockedReason: null,
    }) as User;

  beforeEach(async () => {
    usersService = {
      findByIdOrFail: jest.fn(),
      updateRole: jest.fn(),
      invalidateTokensBefore: jest.fn(),
    };

    sessionsService = {
      revokeAllSessions: jest.fn().mockResolvedValue(1),
    };

    auditLogService = {
      recordAfterMutation: jest.fn((write) => write()),
      recordRoleChanged: jest.fn().mockResolvedValue({ id: 'audit-role' }),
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

  const allowedTransitions: Array<[Role, AssignableRole]> = [
    [Role.CUSTOMER, Role.DESIGNER],
    [Role.CUSTOMER, Role.ADMIN],
    [Role.DESIGNER, Role.CUSTOMER],
    [Role.DESIGNER, Role.ADMIN],
    [Role.ADMIN, Role.CUSTOMER],
    [Role.ADMIN, Role.DESIGNER],
  ];

  it.each(allowedTransitions)(
    'allows %s → %s with session/token invalidation and ROLE_CHANGED audit',
    async (fromRole, toRole) => {
      usersService.findByIdOrFail
        .mockResolvedValueOnce(baseUser(fromRole))
        .mockResolvedValueOnce(baseUser(toRole));
      usersService.updateRole.mockResolvedValue(baseUser(toRole));

      const result = await service.updateUserRole(
        superAdminActor,
        targetId,
        toRole,
      );

      expect(result.role).toBe(toRole);
      expect(usersService.updateRole).toHaveBeenCalledWith(targetId, toRole);
      expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(targetId);
      expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
        targetId,
        expect.any(Date),
      );
      expect(auditLogService.recordRoleChanged).toHaveBeenCalledWith(
        expect.objectContaining({
          actor: superAdminActor,
          targetId,
          before: expect.objectContaining({ role: fromRole }),
          after: expect.objectContaining({ role: toRole }),
        }),
      );
    },
  );

  it('rejects modifying a SUPER_ADMIN target', async () => {
    usersService.findByIdOrFail.mockResolvedValue(baseUser(Role.SUPER_ADMIN));

    await expect(
      service.updateUserRole(superAdminActor, targetId, Role.ADMIN),
    ).rejects.toThrow(
      new ForbiddenException(
        'Super admin accounts cannot be modified through this endpoint',
      ),
    );
  });

  it('rejects super admin self role change', async () => {
    await expect(
      service.updateUserRole(superAdminActor, superAdminActor.id, Role.ADMIN),
    ).rejects.toThrow(
      new ForbiddenException('You cannot change your own role'),
    );
  });

  it('rejects assigning the same role', async () => {
    usersService.findByIdOrFail.mockResolvedValue(baseUser(Role.CUSTOMER));

    await expect(
      service.updateUserRole(superAdminActor, targetId, Role.CUSTOMER),
    ).rejects.toThrow(BadRequestException);
  });

  it('does not audit failed role updates', async () => {
    usersService.findByIdOrFail.mockResolvedValue(baseUser(Role.CUSTOMER));
    usersService.updateRole.mockRejectedValue(new Error('db failure'));

    await expect(
      service.updateUserRole(superAdminActor, targetId, Role.ADMIN),
    ).rejects.toThrow('db failure');

    expect(auditLogService.recordRoleChanged).not.toHaveBeenCalled();
  });
});
