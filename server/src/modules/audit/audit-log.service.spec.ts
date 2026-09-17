import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { AuditAction } from '../../common/enums/audit.enum';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AuditLogService } from './audit-log.service';
import { AUDIT_ENTITY_USER } from './constants/audit-entity.constant';
import { AuditLog } from './entities/audit-log.entity';

describe('AuditLogService', () => {
  let service: AuditLogService;
  let repository: {
    create: jest.Mock;
    save: jest.Mock;
  };

  const actor: AuthenticatedUser = {
    id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    email: 'admin@example.com',
    role: Role.ADMIN,
  };

  const targetId = '11111111-1111-1111-1111-111111111111';

  beforeEach(async () => {
    repository = {
      create: jest.fn((payload) => payload as AuditLog),
      save: jest.fn(async (entry) => ({
        ...(entry as AuditLog),
        id: 'audit-log-id',
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditLogService,
        {
          provide: getRepositoryToken(AuditLog),
          useValue: repository,
        },
      ],
    }).compile();

    service = module.get(AuditLogService);
  });

  it('persists USER_BLOCKED with actor and target', async () => {
    await service.recordUserBlocked({
      actor,
      targetId,
      before: {
        role: Role.CUSTOMER,
        isActive: true,
        isBlocked: false,
        blockedReason: null,
      },
      after: {
        role: Role.CUSTOMER,
        isActive: true,
        isBlocked: true,
        blockedReason: 'Policy violation',
      },
      description: 'Policy violation',
      metadata: { ipAddress: '127.0.0.1', userAgent: 'jest' },
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: actor.id,
        actorEmail: actor.email,
        action: AuditAction.USER_BLOCKED,
        entityType: AUDIT_ENTITY_USER,
        entityId: targetId,
        description: 'Policy violation',
        ipAddress: '127.0.0.1',
        userAgent: 'jest',
        before: expect.objectContaining({ isBlocked: false }),
        after: expect.objectContaining({ isBlocked: true }),
      }),
    );
    expect(repository.save).toHaveBeenCalled();
  });

  it('persists USER_UNBLOCKED with actor and target', async () => {
    await service.recordUserUnblocked({
      actor,
      targetId,
      before: {
        role: Role.CUSTOMER,
        isActive: true,
        isBlocked: true,
        blockedReason: 'Policy violation',
      },
      after: {
        role: Role.CUSTOMER,
        isActive: true,
        isBlocked: false,
        blockedReason: null,
      },
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        actorId: actor.id,
        entityId: targetId,
        action: AuditAction.USER_UNBLOCKED,
      }),
    );
  });

  it('persists ROLE_CHANGED with previous and new role only in before/after', async () => {
    await service.recordRoleChanged({
      actor,
      targetId,
      before: {
        role: Role.CUSTOMER,
        isActive: true,
        isBlocked: false,
        blockedReason: null,
      },
      after: {
        role: Role.ADMIN,
        isActive: true,
        isBlocked: false,
        blockedReason: null,
      },
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AuditAction.ROLE_CHANGED,
        before: { role: Role.CUSTOMER },
        after: { role: Role.ADMIN },
      }),
    );
  });

  it('persists PROFILE_UPDATED for self-service profile changes', async () => {
    await service.recordProfileUpdated({
      actor,
      before: {
        firstName: 'Ada',
        lastName: 'Okafor',
        phone: null,
        gender: 'undisclosed' as never,
        dateOfBirth: null,
        acceptsMarketingEmails: true,
        isPhoneVerified: false,
        avatarPublicId: null,
      },
      after: {
        firstName: 'Ada',
        lastName: 'Okafor',
        phone: '+2348031234567',
        gender: 'undisclosed' as never,
        dateOfBirth: null,
        acceptsMarketingEmails: true,
        isPhoneVerified: false,
        avatarPublicId:
          'users/11111111-1111-1111-1111-111111111111/avatar.webp',
      },
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AuditAction.PROFILE_UPDATED,
        entityId: actor.id,
        actorId: actor.id,
      }),
    );
  });

  it('persists PASSWORD_CHANGED without credential snapshots', async () => {
    await service.recordPasswordChanged({ actor });

    const payload = repository.create.mock.calls[0][0] as AuditLog;
    expect(payload.action).toBe(AuditAction.PASSWORD_CHANGED);
    expect(payload.before).toBeNull();
    expect(payload.after).toBeNull();
    expect(
      JSON.stringify({ before: payload.before, after: payload.after }),
    ).not.toMatch(/password|hash|token/i);
  });

  it('persists ADDRESS_CREATED with actor from JWT', async () => {
    const addressId = '55555555-5555-5555-5555-555555555555';

    await service.recordAddressCreated({
      actor,
      addressId,
      after: {
        label: 'Home',
        type: 'shipping' as never,
        recipientName: 'Ada Okafor',
        city: 'Lekki',
        state: 'Lagos',
        country: 'Nigeria',
        isDefault: true,
      },
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AuditAction.ADDRESS_CREATED,
        entityType: 'address',
        entityId: addressId,
        actorId: actor.id,
      }),
    );
  });

  it('strips credential fields from before/after snapshots', async () => {
    await service.record({
      action: AuditAction.USER_BLOCKED,
      entityType: AUDIT_ENTITY_USER,
      entityId: targetId,
      actor,
      before: {
        role: Role.CUSTOMER,
        passwordHash: 'secret-hash',
        refreshToken: 'refresh-token',
      },
      after: {
        role: Role.CUSTOMER,
        accessToken: 'access-token',
        authorization: 'Bearer token',
      },
    });

    const payload = repository.create.mock.calls[0][0] as AuditLog;
    expect(payload.before).toEqual({ role: Role.CUSTOMER });
    expect(payload.after).toEqual({ role: Role.CUSTOMER });
    expect(JSON.stringify(payload)).not.toMatch(
      /secret-hash|refresh-token|access-token|Bearer token/,
    );
  });

  it('rethrows audit persistence failures from recordAfterMutation', async () => {
    repository.save.mockRejectedValueOnce(new Error('audit write failed'));

    await expect(
      service.recordAfterMutation(() =>
        service.recordUserBlocked({
          actor,
          targetId,
          before: {
            role: Role.CUSTOMER,
            isActive: true,
            isBlocked: false,
            blockedReason: null,
          },
          after: {
            role: Role.CUSTOMER,
            isActive: true,
            isBlocked: true,
            blockedReason: 'test',
          },
        }),
      ),
    ).rejects.toThrow('audit write failed');
  });
});
