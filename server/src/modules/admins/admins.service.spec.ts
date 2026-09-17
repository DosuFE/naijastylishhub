import {
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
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
import { AdminUserListQueryDto } from './dto/admin-user-list-query.dto';

describe('AdminsService', () => {
  let service: AdminsService;
  let usersService: jest.Mocked<
    Pick<
      UsersService,
      | 'listPaginated'
      | 'findByIdOrFail'
      | 'blockUser'
      | 'activateUser'
      | 'invalidateTokensBefore'
      | 'updateRole'
    >
  >;
  let sessionsService: jest.Mocked<Pick<SessionsService, 'revokeAllSessions'>>;
  let auditLogService: jest.Mocked<
    Pick<
      AuditLogService,
      | 'recordAfterMutation'
      | 'recordUserBlocked'
      | 'recordUserUnblocked'
      | 'recordRoleChanged'
    >
  >;

  const customerId = '11111111-1111-1111-1111-111111111111';
  const adminId = '22222222-2222-2222-2222-222222222222';
  const superAdminId = '33333333-3333-3333-3333-333333333333';

  const adminActor: AuthenticatedUser = {
    id: adminId,
    email: 'admin@example.com',
    role: Role.ADMIN,
  };

  const superAdminActor: AuthenticatedUser = {
    id: superAdminId,
    email: 'super@example.com',
    role: Role.SUPER_ADMIN,
  };

  const customerUser = {
    id: customerId,
    firstName: 'Ada',
    lastName: 'Okafor',
    email: 'ada@example.com',
    phone: '+2348031234567',
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    avatarUrl: null,
    isEmailVerified: true,
    isPhoneVerified: false,
    isActive: true,
    isBlocked: false,
    blockedReason: null,
    lastLoginAt: new Date('2026-01-01T00:00:00.000Z'),
    createdAt: new Date('2025-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    fullName: 'Ada Okafor',
  } as User;

  const staffUser = {
    ...customerUser,
    id: adminId,
    role: Role.ADMIN,
    email: 'admin@example.com',
  } as User;

  beforeEach(async () => {
    usersService = {
      listPaginated: jest.fn(),
      findByIdOrFail: jest.fn(),
      blockUser: jest.fn(),
      activateUser: jest.fn(),
      invalidateTokensBefore: jest.fn(),
      updateRole: jest.fn(),
    };

    sessionsService = {
      revokeAllSessions: jest.fn().mockResolvedValue(1),
    };

    auditLogService = {
      recordAfterMutation: jest.fn((write) => write()),
      recordUserBlocked: jest.fn().mockResolvedValue({ id: 'audit-1' }),
      recordUserUnblocked: jest.fn().mockResolvedValue({ id: 'audit-2' }),
      recordRoleChanged: jest.fn().mockResolvedValue({ id: 'audit-3' }),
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

  describe('listUsers', () => {
    it('maps paginated users to safe admin summaries', async () => {
      const query = new AdminUserListQueryDto();
      query.page = 1;
      query.limit = 20;

      usersService.listPaginated.mockResolvedValue({
        items: [customerUser],
        meta: {
          page: 1,
          limit: 20,
          totalItems: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      });

      const result = await service.listUsers(query);

      expect(result.items[0]).toMatchObject({
        id: customerId,
        email: 'ada@example.com',
        role: Role.CUSTOMER,
      });
      expect(result.items[0]).not.toHaveProperty('passwordHash');
      expect(result.items[0]).not.toHaveProperty('tokensInvalidBefore');
    });
  });

  describe('getUser', () => {
    it('returns 404 when the user does not exist', async () => {
      usersService.findByIdOrFail.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(service.getUser(customerId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('blockUser', () => {
    it('delegates to UsersService.blockUser, invalidates sessions/tokens, and audits', async () => {
      usersService.findByIdOrFail.mockResolvedValue(customerUser);
      usersService.blockUser.mockResolvedValue({
        ...customerUser,
        isBlocked: true,
        blockedReason: 'Policy violation',
      } as User);

      const result = await service.blockUser(
        adminActor,
        customerId,
        'Policy violation',
      );

      expect(usersService.blockUser).toHaveBeenCalledWith(
        customerId,
        'Policy violation',
      );
      expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(
        customerId,
      );
      expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
        customerId,
        expect.any(Date),
      );
      expect(auditLogService.recordUserBlocked).toHaveBeenCalledWith(
        expect.objectContaining({
          actor: adminActor,
          targetId: customerId,
          description: 'Policy violation',
          before: expect.objectContaining({ isBlocked: false }),
          after: expect.objectContaining({ isBlocked: true }),
        }),
      );
      expect(result.isBlocked).toBe(true);
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('rejects blocking staff accounts with 403 and does not audit', async () => {
      usersService.findByIdOrFail.mockResolvedValue(staffUser);

      await expect(
        service.blockUser(adminActor, adminId, 'test'),
      ).rejects.toThrow(ForbiddenException);

      expect(usersService.blockUser).not.toHaveBeenCalled();
      expect(sessionsService.revokeAllSessions).not.toHaveBeenCalled();
      expect(auditLogService.recordUserBlocked).not.toHaveBeenCalled();
    });

    it('rejects self-block with 403 and does not audit', async () => {
      await expect(
        service.blockUser(adminActor, adminId, 'self'),
      ).rejects.toThrow(
        new ForbiddenException('You cannot block your own account'),
      );

      expect(usersService.findByIdOrFail).not.toHaveBeenCalled();
      expect(usersService.blockUser).not.toHaveBeenCalled();
      expect(auditLogService.recordUserBlocked).not.toHaveBeenCalled();
    });

    it('does not audit when blockUser mutation fails', async () => {
      usersService.findByIdOrFail.mockResolvedValue(customerUser);
      usersService.blockUser.mockRejectedValue(new Error('db failure'));

      await expect(
        service.blockUser(adminActor, customerId, 'test'),
      ).rejects.toThrow('db failure');

      expect(auditLogService.recordUserBlocked).not.toHaveBeenCalled();
    });
  });

  describe('activateUser', () => {
    it('delegates to UsersService.activateUser and audits', async () => {
      usersService.findByIdOrFail.mockResolvedValue({
        ...customerUser,
        isBlocked: true,
      } as User);
      usersService.activateUser.mockResolvedValue({
        ...customerUser,
        isBlocked: false,
        blockedReason: null,
      } as User);

      const result = await service.activateUser(adminActor, customerId);

      expect(usersService.activateUser).toHaveBeenCalledWith(customerId);
      expect(auditLogService.recordUserUnblocked).toHaveBeenCalledWith(
        expect.objectContaining({
          actor: adminActor,
          targetId: customerId,
          before: expect.objectContaining({ isBlocked: true }),
          after: expect.objectContaining({ isBlocked: false }),
        }),
      );
      expect(result.isBlocked).toBe(false);
    });

    it('rejects activating staff accounts with 403 and does not audit', async () => {
      usersService.findByIdOrFail.mockResolvedValue(staffUser);

      await expect(service.activateUser(adminActor, adminId)).rejects.toThrow(
        ForbiddenException,
      );

      expect(usersService.activateUser).not.toHaveBeenCalled();
      expect(auditLogService.recordUserUnblocked).not.toHaveBeenCalled();
    });
  });

  describe('updateUserRole', () => {
    it('updates the role, revokes sessions/tokens, and audits role change', async () => {
      usersService.findByIdOrFail.mockResolvedValue(customerUser);
      usersService.updateRole.mockResolvedValue({
        ...customerUser,
        role: Role.ADMIN,
      } as User);

      const result = await service.updateUserRole(
        superAdminActor,
        customerId,
        Role.ADMIN,
      );

      expect(usersService.updateRole).toHaveBeenCalledWith(
        customerId,
        Role.ADMIN,
      );
      expect(sessionsService.revokeAllSessions).toHaveBeenCalledWith(
        customerId,
      );
      expect(usersService.invalidateTokensBefore).toHaveBeenCalledWith(
        customerId,
        expect.any(Date),
      );
      expect(auditLogService.recordRoleChanged).toHaveBeenCalledWith(
        expect.objectContaining({
          actor: superAdminActor,
          targetId: customerId,
          before: expect.objectContaining({ role: Role.CUSTOMER }),
          after: expect.objectContaining({ role: Role.ADMIN }),
        }),
      );
      expect(result.role).toBe(Role.ADMIN);
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('allows demoting an admin to customer', async () => {
      usersService.findByIdOrFail.mockResolvedValue(staffUser);
      usersService.updateRole.mockResolvedValue({
        ...staffUser,
        role: Role.CUSTOMER,
      } as User);

      const result = await service.updateUserRole(
        superAdminActor,
        adminId,
        Role.CUSTOMER,
      );

      expect(result.role).toBe(Role.CUSTOMER);
    });

    it('rejects self role modification', async () => {
      await expect(
        service.updateUserRole(superAdminActor, superAdminId, Role.ADMIN),
      ).rejects.toThrow(
        new ForbiddenException('You cannot change your own role'),
      );

      expect(usersService.updateRole).not.toHaveBeenCalled();
      expect(auditLogService.recordRoleChanged).not.toHaveBeenCalled();
    });

    it('rejects modifying a super admin target', async () => {
      usersService.findByIdOrFail.mockResolvedValue({
        ...customerUser,
        id: superAdminId,
        role: Role.SUPER_ADMIN,
      } as User);

      await expect(
        service.updateUserRole(adminActor, superAdminId, Role.ADMIN),
      ).rejects.toThrow(ForbiddenException);

      expect(usersService.updateRole).not.toHaveBeenCalled();
      expect(auditLogService.recordRoleChanged).not.toHaveBeenCalled();
    });

    it('rejects assigning the same role', async () => {
      usersService.findByIdOrFail.mockResolvedValue(customerUser);

      await expect(
        service.updateUserRole(superAdminActor, customerId, Role.CUSTOMER),
      ).rejects.toThrow(BadRequestException);

      expect(usersService.updateRole).not.toHaveBeenCalled();
      expect(auditLogService.recordRoleChanged).not.toHaveBeenCalled();
    });

    it('does not audit when role update fails', async () => {
      usersService.findByIdOrFail.mockResolvedValue(customerUser);
      usersService.updateRole.mockRejectedValue(new Error('db failure'));

      await expect(
        service.updateUserRole(superAdminActor, customerId, Role.ADMIN),
      ).rejects.toThrow('db failure');

      expect(auditLogService.recordRoleChanged).not.toHaveBeenCalled();
    });
  });
});
