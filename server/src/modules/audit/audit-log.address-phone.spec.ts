import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { AuditAction } from '../../common/enums/audit.enum';
import { AddressType } from '../../common/enums/user.enum';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AuditLogService } from './audit-log.service';
import { AuditLog } from './entities/audit-log.entity';

describe('AuditLogService — address and phone verification (Phase 2.2.10.5)', () => {
  let service: AuditLogService;
  let repository: {
    create: jest.Mock;
    save: jest.Mock;
  };

  const actor: AuthenticatedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'ada@example.com',
    role: Role.CUSTOMER,
  };

  const addressId = '55555555-5555-5555-5555-555555555555';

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

  it('persists ADDRESS_UPDATED with actor from JWT only', async () => {
    await service.recordAddressUpdated({
      actor,
      addressId,
      before: {
        label: 'Home',
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        city: 'Lekki',
        state: 'Lagos',
        country: 'Nigeria',
        isDefault: false,
      },
      after: {
        label: 'Home',
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        city: 'Victoria Island',
        state: 'Lagos',
        country: 'Nigeria',
        isDefault: true,
      },
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AuditAction.ADDRESS_UPDATED,
        entityType: 'address',
        entityId: addressId,
        actorId: actor.id,
        actorEmail: actor.email,
      }),
    );
    expect(JSON.stringify(repository.create.mock.calls[0][0])).not.toContain(
      '+234',
    );
  });

  it('persists ADDRESS_DELETED with actor from JWT only', async () => {
    await service.recordAddressDeleted({
      actor,
      addressId,
      before: {
        label: 'Home',
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        city: 'Lekki',
        state: 'Lagos',
        country: 'Nigeria',
        isDefault: true,
      },
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: AuditAction.ADDRESS_DELETED,
        entityId: addressId,
        actorId: actor.id,
        after: null,
      }),
    );
  });

  it('persists PHONE_VERIFIED without OTP, phone, or token fields', async () => {
    await service.recordPhoneVerified({
      actor,
      before: { isPhoneVerified: false },
      after: { isPhoneVerified: true },
    });

    const payload = repository.create.mock.calls[0][0] as AuditLog;
    expect(payload.action).toBe(AuditAction.PHONE_VERIFIED);
    expect(payload.entityId).toBe(actor.id);
    expect(payload.actorId).toBe(actor.id);
    expect(payload.before).toEqual({ isPhoneVerified: false });
    expect(payload.after).toEqual({ isPhoneVerified: true });
    expect(JSON.stringify(payload)).not.toMatch(/482910|\+234|token|otp|code/i);
  });

  it('strips OTP and credential keys from address audit snapshots at persistence', async () => {
    await service.recordAddressUpdated({
      actor,
      addressId,
      before: {
        label: 'Home',
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        city: 'Lekki',
        state: 'Lagos',
        country: 'Nigeria',
        isDefault: false,
        otp: '482910',
        code: '482910',
        passwordHash: 'secret',
      } as never,
      after: {
        label: 'Home',
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        city: 'Ikeja',
        state: 'Lagos',
        country: 'Nigeria',
        isDefault: false,
        refreshToken: 'refresh',
      } as never,
    });

    const payload = repository.create.mock.calls[0][0] as AuditLog;
    expect(payload.before).not.toHaveProperty('otp');
    expect(payload.before).not.toHaveProperty('code');
    expect(payload.before).not.toHaveProperty('passwordHash');
    expect(payload.after).not.toHaveProperty('refreshToken');
    expect(JSON.stringify(payload)).not.toMatch(/482910|secret|refresh/);
  });

  it('persists PROFILE_UPDATED avatar changes using avatarPublicId only', async () => {
    await service.recordProfileUpdated({
      actor,
      before: {
        firstName: 'Ada',
        lastName: 'Okafor',
        phone: '+2348031234567',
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
        avatarPublicId: `users/${actor.id}/avatar.webp`,
      },
    });

    const payload = repository.create.mock.calls[0][0] as AuditLog;
    expect(payload.action).toBe(AuditAction.PROFILE_UPDATED);
    expect(payload.after).toEqual(
      expect.objectContaining({
        avatarPublicId: `users/${actor.id}/avatar.webp`,
      }),
    );
    expect(JSON.stringify(payload.after)).not.toMatch(/https?:\/\//);
  });
});
