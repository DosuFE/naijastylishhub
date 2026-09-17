import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { QueryFailedError } from 'typeorm';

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

describe('UsersService — profile (Phase 2.2.9)', () => {
  let service: UsersService;
  let userRepository: jest.Mocked<
    Pick<
      UserRepository,
      'findById' | 'updateProfile' | 'findByPhoneExcludingId'
    >
  >;
  let auditLogService: jest.Mocked<
    Pick<AuditLogService, 'recordAfterMutation' | 'recordProfileUpdated'>
  >;
  let phoneVerificationService: { invalidateOtpState: jest.Mock };

  const userId = '11111111-1111-1111-1111-111111111111';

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
    avatarUrl: null,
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
      findByPhoneExcludingId: jest.fn(),
    };

    auditLogService = {
      recordAfterMutation: jest.fn(async (write) => write()),
      recordProfileUpdated: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    };

    const uploadsService = {
      resolvePublicUrl: jest.fn(),
      tryRemoveOwned: jest.fn(),
    };

    phoneVerificationService = {
      invalidateOtpState: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UserRepository, useValue: userRepository },
        { provide: AuditLogService, useValue: auditLogService },
        { provide: UploadsService, useValue: uploadsService },
        {
          provide: PhoneVerificationService,
          useValue: phoneVerificationService,
        },
      ],
    }).compile();

    service = module.get(UsersService);
  });

  it('returns a sanitized profile from getProfile', async () => {
    userRepository.findById.mockResolvedValue(baseUser);

    const profile = await service.getProfile(userId);

    expect(profile.email).toBe(baseUser.email);
    expect(profile).not.toHaveProperty('passwordHash');
    expect(profile).not.toHaveProperty('providerId');
  });

  it('rejects an empty profile update', async () => {
    userRepository.findById.mockResolvedValue(baseUser);

    await expect(service.updateProfile(actor, {})).rejects.toThrow(
      BadRequestException,
    );
  });

  it('updates allowed fields and writes audit from JWT actor', async () => {
    userRepository.findById.mockResolvedValue(baseUser);
    userRepository.updateProfile.mockResolvedValue({
      ...baseUser,
      firstName: 'Chidinma',
    } as User);

    const result = await service.updateProfile(actor, {
      firstName: 'Chidinma',
    });

    expect(result.firstName).toBe('Chidinma');
    expect(userRepository.updateProfile).toHaveBeenCalledWith(userId, {
      firstName: 'Chidinma',
    });
    expect(auditLogService.recordProfileUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        before: expect.objectContaining({ firstName: 'Ada' }),
        after: expect.objectContaining({ firstName: 'Chidinma' }),
      }),
    );
  });

  it('rejects duplicate phone numbers with 409', async () => {
    userRepository.findById.mockResolvedValue(baseUser);

    const duplicateError = new QueryFailedError(
      'UPDATE users',
      [],
      Object.assign(new Error('duplicate key'), { code: '23505' }),
    );

    userRepository.updateProfile.mockRejectedValue(duplicateError);

    await expect(
      service.updateProfile(actor, { phone: '08031234567' }),
    ).rejects.toThrow(ConflictException);
  });

  it('resets isPhoneVerified when the phone changes', async () => {
    userRepository.findById.mockResolvedValue({
      ...baseUser,
      phone: '+2348012345678',
      isPhoneVerified: true,
    } as User);
    userRepository.updateProfile.mockResolvedValue({
      ...baseUser,
      phone: '+2348031234567',
      isPhoneVerified: false,
    } as User);

    await service.updateProfile(actor, { phone: '08031234567' });

    expect(userRepository.updateProfile).toHaveBeenCalledWith(userId, {
      phone: '+2348031234567',
      isPhoneVerified: false,
    });
  });

  it('invalidates phone OTP state when the phone changes', async () => {
    userRepository.findById.mockResolvedValue({
      ...baseUser,
      phone: '+2348012345678',
      isPhoneVerified: true,
    } as User);
    userRepository.updateProfile.mockResolvedValue({
      ...baseUser,
      phone: '+2348031234567',
      isPhoneVerified: false,
    } as User);

    await service.updateProfile(actor, { phone: '08031234567' });

    expect(phoneVerificationService.invalidateOtpState).toHaveBeenCalledWith(
      userId,
    );
  });

  it('throws NotFoundException when the user no longer exists after update', async () => {
    userRepository.findById.mockResolvedValue(baseUser);
    userRepository.updateProfile.mockResolvedValue(null);

    await expect(
      service.updateProfile(actor, { lastName: 'Smith' }),
    ).rejects.toThrow(NotFoundException);
  });
});
