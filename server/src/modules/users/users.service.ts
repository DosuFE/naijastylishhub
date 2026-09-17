import {
  BadRequestException,
  ConflictException,
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError } from 'typeorm';

import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { paginate } from '../../common/utils/pagination.util';
import { normalizeNigerianPhone } from '../../common/utils/phone.util';
import { Role } from '../../common/enums/role.enum';
import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { AuditLogService } from '../audit/audit-log.service';
import type { AuditRequestMetadata } from '../audit/types/audit-log.types';
import { captureProfileAuditState } from '../audit/utils/audit-snapshot.util';
import { PhoneVerificationService } from '../auth/phone-verification/phone-verification.service';
import { UploadsService } from '../uploads/uploads.service';
import {
  assertUserUploadOwnership,
  extractOwnedUserUploadPublicId,
} from '../uploads/utils/upload-ownership.util';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User } from './entities/user.entity';
import { UserProfile } from './types/user-profile.type';
import { toUserProfile } from './utils/to-user-profile.util';
import {
  CreateUserInput,
  UserProfileUpdatePayload,
  UserRepository,
} from './repositories/user.repository';

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class UsersService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly auditLogService: AuditLogService,
    private readonly uploadsService: UploadsService,
    @Inject(forwardRef(() => PhoneVerificationService))
    private readonly phoneVerificationService: PhoneVerificationService,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findById(id);
  }

  async findByIdOrFail(id: string): Promise<User> {
    const user = await this.userRepository.findById(id);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await this.findByIdOrFail(userId);

    return toUserProfile(user);
  }

  async updateProfile(
    actor: AuthenticatedUser,
    dto: UpdateProfileDto,
    metadata?: AuditRequestMetadata,
  ): Promise<UserProfile> {
    if (!this.hasProfileChanges(dto)) {
      throw new BadRequestException(
        'At least one profile field must be provided',
      );
    }

    const user = await this.findByIdOrFail(actor.id);
    const before = captureProfileAuditState(user);
    const update = this.buildProfileUpdate(user, dto);

    if (Object.keys(update).length === 0) {
      throw new BadRequestException('No profile changes to apply');
    }

    let updated: User;

    try {
      const saved = await this.userRepository.updateProfile(actor.id, update);

      if (!saved) {
        throw new NotFoundException('User not found');
      }

      updated = saved;
    } catch (error) {
      if (this.isPhoneUniqueViolation(error)) {
        throw new ConflictException(
          'An account with this phone number already exists',
        );
      }

      throw error;
    }

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordProfileUpdated({
        actor,
        before,
        after: captureProfileAuditState(updated),
        metadata,
      }),
    );

    if (dto.phone !== undefined && update.phone !== undefined) {
      await this.phoneVerificationService.invalidateOtpState(actor.id);
    }

    if (dto.avatarPublicId !== undefined) {
      const newPublicId = dto.avatarPublicId.trim();
      const previousPublicId = extractOwnedUserUploadPublicId(
        user.avatarUrl,
        actor.id,
      );

      if (
        previousPublicId &&
        previousPublicId.toLowerCase() !== newPublicId.toLowerCase()
      ) {
        await this.uploadsService.tryRemoveOwned(actor.id, previousPublicId);
      }
    }

    return toUserProfile(updated);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findByEmail(email);
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.userRepository.findByEmailWithPassword(email);
  }

  async findByPhone(phone: string): Promise<User | null> {
    return this.userRepository.findByPhone(phone);
  }

  async findByProvider(
    provider: AuthProvider,
    providerId: string,
  ): Promise<User | null> {
    return this.userRepository.findByProvider(provider, providerId);
  }

  async createUser(data: CreateUserInput): Promise<User> {
    return this.userRepository.createUser(data);
  }

  async save(user: User): Promise<User> {
    return this.userRepository.save(user);
  }

  async existsByEmail(email: string): Promise<boolean> {
    return this.userRepository.existsByEmail(email);
  }

  async recordLogin(id: string): Promise<void> {
    await this.userRepository.updateLastLogin(id, new Date());
  }

  async invalidateTokensBefore(id: string, at: Date): Promise<void> {
    await this.userRepository.setTokensInvalidBefore(id, at);
  }

  async findByIdWithPassword(id: string): Promise<User | null> {
    return this.userRepository.findByIdWithPassword(id);
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await this.userRepository.updatePassword(id, passwordHash, new Date());
  }

  async markEmailVerified(id: string): Promise<void> {
    await this.userRepository.markEmailVerified(id);
  }

  async listPaginated(
    query: PaginationQueryDto,
  ): Promise<PaginatedResult<User>> {
    const { items, total } = await this.userRepository.findPaginated({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    return paginate(items, total, query.page, query.limit);
  }

  // ============================================================
  // ACCOUNT STATE MANAGEMENT
  // ============================================================

  async blockUser(id: string, reason?: string): Promise<User> {
    const user = await this.findByIdOrFail(id);

    user.isBlocked = true;
    user.blockedReason = reason?.trim() || null;

    return this.userRepository.save(user);
  }

  async activateUser(id: string): Promise<User> {
    const user = await this.findByIdOrFail(id);

    user.isActive = true;
    user.isBlocked = false;
    user.blockedReason = null;

    return this.userRepository.save(user);
  }

  async updateRole(id: string, role: Role): Promise<User> {
    await this.findByIdOrFail(id);
    await this.userRepository.updateRole(id, role);

    return this.findByIdOrFail(id);
  }

  private hasProfileChanges(dto: UpdateProfileDto): boolean {
    return (
      dto.firstName !== undefined ||
      dto.lastName !== undefined ||
      dto.phone !== undefined ||
      dto.gender !== undefined ||
      dto.dateOfBirth !== undefined ||
      dto.acceptsMarketingEmails !== undefined ||
      dto.avatarPublicId !== undefined
    );
  }

  private buildProfileUpdate(
    user: User,
    dto: UpdateProfileDto,
  ): UserProfileUpdatePayload {
    const update: UserProfileUpdatePayload = {};

    if (dto.firstName !== undefined) {
      update.firstName = dto.firstName.trim();
    }

    if (dto.lastName !== undefined) {
      update.lastName = dto.lastName.trim();
    }

    if (dto.gender !== undefined) {
      update.gender = dto.gender;
    }

    if (dto.dateOfBirth !== undefined) {
      update.dateOfBirth = dto.dateOfBirth;
    }

    if (dto.acceptsMarketingEmails !== undefined) {
      update.acceptsMarketingEmails = dto.acceptsMarketingEmails;
    }

    if (dto.phone !== undefined) {
      const normalized = normalizeNigerianPhone(dto.phone);

      if (!normalized) {
        throw new BadRequestException(
          'Please provide a valid Nigerian phone number',
        );
      }

      if (normalized !== user.phone) {
        update.phone = normalized;
        update.isPhoneVerified = false;
      }
    }

    if (dto.avatarPublicId !== undefined) {
      const publicId = dto.avatarPublicId.trim();
      assertUserUploadOwnership(publicId, user.id);

      const currentPublicId = extractOwnedUserUploadPublicId(
        user.avatarUrl,
        user.id,
      );

      if (publicId.toLowerCase() !== currentPublicId?.toLowerCase()) {
        update.avatarUrl = this.uploadsService.resolvePublicUrl(publicId);
      }
    }

    return update;
  }

  private isPhoneUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverCode = (error.driverError as { code?: string } | undefined)
      ?.code;

    const code = (error as unknown as { code?: string }).code ?? driverCode;

    return code === PG_UNIQUE_VIOLATION;
  }
}
