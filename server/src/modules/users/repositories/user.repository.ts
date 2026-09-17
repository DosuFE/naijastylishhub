import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';
import { User } from '../entities/user.entity';

/**
 * Columns a profile update may touch. Restricting the shape keeps role,
 * password and verification flags out of reach of a generic update path.
 */
export type UserProfileUpdate = Partial<
  Pick<
    User,
    | 'firstName'
    | 'lastName'
    | 'phone'
    | 'avatarUrl'
    | 'gender'
    | 'dateOfBirth'
    | 'acceptsMarketingEmails'
  >
>;

/** Internal payload allowing server-side verification flag resets on phone change. */
export type UserProfileUpdatePayload = UserProfileUpdate &
  Partial<Pick<User, 'isPhoneVerified'>>;

/**
 * Safe input for user creation. Role is intentionally excluded — callers
 * cannot elevate privileges through registration, OAuth, or any generic path.
 * New accounts always receive {@link Role.CUSTOMER}; staff roles are assigned
 * only through the dedicated admin role-management endpoint.
 */
export type CreateUserInput = Omit<Partial<User>, 'role'>;

@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({ where: { email } });
  }

  /**
   * `passwordHash` is `select: false` on the entity, so authentication has to
   * ask for it explicitly. Nothing else in the codebase should call this.
   */
  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.repository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findByIdWithPassword(id: string): Promise<User | null> {
    return this.repository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :id', { id })
      .getOne();
  }

  async findByPhone(phone: string): Promise<User | null> {
    return this.repository.findOne({ where: { phone } });
  }

  async findByPhoneExcludingId(
    phone: string,
    excludeId: string,
  ): Promise<User | null> {
    return this.repository
      .createQueryBuilder('user')
      .where('user.phone = :phone', { phone })
      .andWhere('user.id != :excludeId', { excludeId })
      .getOne();
  }

  async findByProvider(
    provider: AuthProvider,
    providerId: string,
  ): Promise<User | null> {
    return this.repository.findOne({ where: { provider, providerId } });
  }

  async createUser(data: CreateUserInput): Promise<User> {
    const user = this.repository.create({
      ...data,
      role: Role.CUSTOMER,
    });

    return this.repository.save(user);
  }

  async save(user: User): Promise<User> {
    return this.repository.save(user);
  }

  async existsByEmail(email: string): Promise<boolean> {
    return this.repository.exists({ where: { email } });
  }

  async updateLastLogin(id: string, at: Date): Promise<void> {
    await this.repository.update({ id }, { lastLoginAt: at });
  }

  async setTokensInvalidBefore(id: string, at: Date): Promise<void> {
    await this.repository.update({ id }, { tokensInvalidBefore: at });
  }

  async updatePassword(
    id: string,
    passwordHash: string,
    passwordChangedAt: Date,
  ): Promise<void> {
    await this.repository.update({ id }, { passwordHash, passwordChangedAt });
  }

  async markEmailVerified(id: string): Promise<void> {
    await this.repository.update({ id }, { isEmailVerified: true });
  }

  async updateProfile(
    id: string,
    data: UserProfileUpdatePayload,
  ): Promise<User | null> {
    await this.repository.update({ id }, data);

    return this.findById(id);
  }

  async setPhoneVerified(id: string, verified: boolean): Promise<void> {
    await this.repository.update({ id }, { isPhoneVerified: verified });
  }

  async updateRole(id: string, role: User['role']): Promise<void> {
    await this.repository.update({ id }, { role });
  }

  async findPaginated(options: {
    page: number;
    limit: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
  }): Promise<{ items: User[]; total: number }> {
    const allowedSortColumns = new Set([
      'createdAt',
      'email',
      'lastLoginAt',
      'firstName',
      'lastName',
      'role',
    ]);
    const sortBy = allowedSortColumns.has(options.sortBy ?? '')
      ? options.sortBy!
      : 'createdAt';
    const sortOrder = options.sortOrder ?? 'DESC';

    const [items, total] = await this.repository.findAndCount({
      order: { [sortBy]: sortOrder },
      skip: (options.page - 1) * options.limit,
      take: options.limit,
    });

    return { items, total };
  }
}
