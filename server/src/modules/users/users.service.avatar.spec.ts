import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { Role } from '../../common/enums/role.enum';
import { UserGender } from '../../common/enums/user.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AuditLogService } from '../audit/audit-log.service';
import { PhoneVerificationService } from '../auth/phone-verification/phone-verification.service';
import { UploadsService } from '../uploads/uploads.service';
import { User } from './entities/user.entity';
import { UserRepository } from './repositories/user.repository';
import { UsersService } from './users.service';

describe('UsersService — avatar binding (Phase 2.2.10.3)', () => {
  let service: UsersService;
  let userRepository: jest.Mocked<
    Pick<UserRepository, 'findById' | 'updateProfile'>
  >;
  let auditLogService: jest.Mocked<
    Pick<AuditLogService, 'recordAfterMutation' | 'recordProfileUpdated'>
  >;
  let uploadsService: jest.Mocked<
    Pick<UploadsService, 'resolvePublicUrl' | 'tryRemoveOwned'>
  >;

  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '22222222-2222-2222-2222-222222222222';
  const oldPublicId = `users/${userId}/1723890000-old.webp`;
  const newPublicId = `users/${userId}/1723890001-new.webp`;
  const publicUrlBase = 'http://localhost:5000/uploads';

  const actor: AuthenticatedUser = {
    id: userId,
    email: 'ada@example.com',
    role: Role.CUSTOMER,
  };

  const baseUser = {
    id: userId,
    firstName: 'Ada',
    lastName: 'Okafor',
    email: 'ada@example.com',
    phone: null,
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    avatarUrl: `${publicUrlBase}/${oldPublicId}`,
    gender: UserGender.UNDISCLOSED,
    dateOfBirth: null,
    isEmailVerified: true,
    isPhoneVerified: false,
    acceptsMarketingEmails: true,
    isActive: true,
    isBlocked: false,
    lastLoginAt: null,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-06-01T00:00:00.000Z'),
  } as User;

  beforeEach(async () => {
    userRepository = {
      findById: jest.fn(),
      updateProfile: jest.fn(),
    };

    auditLogService = {
      recordAfterMutation: jest.fn(async (write) => write()),
      recordProfileUpdated: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    };

    uploadsService = {
      resolvePublicUrl: jest.fn(
        (publicId: string) => `${publicUrlBase}/${publicId}`,
      ),
      tryRemoveOwned: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UserRepository, useValue: userRepository },
        { provide: AuditLogService, useValue: auditLogService },
        { provide: UploadsService, useValue: uploadsService },
        {
          provide: PhoneVerificationService,
          useValue: {
            invalidateOtpState: jest.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  it('binds a valid owned avatarPublicId and returns avatarUrl in profile', async () => {
    userRepository.findById.mockResolvedValue(baseUser);
    userRepository.updateProfile.mockResolvedValue({
      ...baseUser,
      avatarUrl: `${publicUrlBase}/${newPublicId}`,
    } as User);

    const result = await service.updateProfile(actor, {
      avatarPublicId: newPublicId,
    });

    expect(uploadsService.resolvePublicUrl).toHaveBeenCalledWith(newPublicId);
    expect(userRepository.updateProfile).toHaveBeenCalledWith(userId, {
      avatarUrl: `${publicUrlBase}/${newPublicId}`,
    });
    expect(result.avatarUrl).toBe(`${publicUrlBase}/${newPublicId}`);
  });

  it('rejects a foreign user avatarPublicId with 403', async () => {
    userRepository.findById.mockResolvedValue(baseUser);

    await expect(
      service.updateProfile(actor, {
        avatarPublicId: `users/${otherUserId}/1723890000-ab12cd34.webp`,
      }),
    ).rejects.toThrow(ForbiddenException);

    expect(userRepository.updateProfile).not.toHaveBeenCalled();
  });

  it('rejects malformed avatarPublicId with 400', async () => {
    userRepository.findById.mockResolvedValue(baseUser);

    await expect(
      service.updateProfile(actor, {
        avatarPublicId: 'products/designer-id/file.webp',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(userRepository.updateProfile).not.toHaveBeenCalled();
  });

  it('rejects path traversal in avatarPublicId with 400', async () => {
    userRepository.findById.mockResolvedValue(baseUser);

    await expect(
      service.updateProfile(actor, {
        avatarPublicId: `users/${userId}/../${otherUserId}/file.webp`,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects arbitrary external URLs supplied as avatarPublicId with 400', async () => {
    userRepository.findById.mockResolvedValue(baseUser);

    await expect(
      service.updateProfile(actor, {
        avatarPublicId: 'https://evil.example/avatar.jpg',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('attempts cleanup of the previous owned avatar after a successful bind', async () => {
    userRepository.findById.mockResolvedValue(baseUser);
    userRepository.updateProfile.mockResolvedValue({
      ...baseUser,
      avatarUrl: `${publicUrlBase}/${newPublicId}`,
    } as User);

    await service.updateProfile(actor, { avatarPublicId: newPublicId });

    expect(uploadsService.tryRemoveOwned).toHaveBeenCalledWith(
      userId,
      oldPublicId,
    );
  });

  it('does not fail the profile update when cleanup is best-effort', async () => {
    userRepository.findById.mockResolvedValue(baseUser);
    userRepository.updateProfile.mockResolvedValue({
      ...baseUser,
      avatarUrl: `${publicUrlBase}/${newPublicId}`,
    } as User);

    await expect(
      service.updateProfile(actor, { avatarPublicId: newPublicId }),
    ).resolves.toEqual(
      expect.objectContaining({
        avatarUrl: `${publicUrlBase}/${newPublicId}`,
      }),
    );

    expect(uploadsService.tryRemoveOwned).toHaveBeenCalledWith(
      userId,
      oldPublicId,
    );
  });

  it('does not delete the old avatar before the profile update succeeds', async () => {
    userRepository.findById.mockResolvedValue(baseUser);
    userRepository.updateProfile.mockRejectedValueOnce(
      new NotFoundException('User not found'),
    );

    await expect(
      service.updateProfile(actor, { avatarPublicId: newPublicId }),
    ).rejects.toThrow(NotFoundException);

    expect(uploadsService.tryRemoveOwned).not.toHaveBeenCalled();
  });

  it('writes PROFILE_UPDATED audit with avatarPublicId and no secrets', async () => {
    userRepository.findById.mockResolvedValue(baseUser);
    userRepository.updateProfile.mockResolvedValue({
      ...baseUser,
      avatarUrl: `${publicUrlBase}/${newPublicId}`,
    } as User);

    await service.updateProfile(actor, { avatarPublicId: newPublicId });

    expect(auditLogService.recordProfileUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        before: expect.objectContaining({ avatarPublicId: oldPublicId }),
        after: expect.objectContaining({ avatarPublicId: newPublicId }),
      }),
    );

    const auditPayload = auditLogService.recordProfileUpdated.mock.calls[0][0];
    const serialized = JSON.stringify(auditPayload);

    expect(serialized).not.toMatch(/password|token|secret|authorization/i);
    expect(serialized).not.toContain(publicUrlBase);
  });

  it('skips persistence when rebinding the same avatarPublicId', async () => {
    userRepository.findById.mockResolvedValue(baseUser);

    await expect(
      service.updateProfile(actor, { avatarPublicId: oldPublicId }),
    ).rejects.toThrow(BadRequestException);

    expect(userRepository.updateProfile).not.toHaveBeenCalled();
  });
});
