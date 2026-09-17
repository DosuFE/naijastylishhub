import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, IsNull, Repository } from 'typeorm';

import { AddressType } from '../../../common/enums/user.enum';
import { Address } from '../entities/address.entity';

export type CreateAddressInput = Pick<
  Address,
  | 'userId'
  | 'label'
  | 'type'
  | 'recipientName'
  | 'phone'
  | 'alternatePhone'
  | 'addressLine1'
  | 'addressLine2'
  | 'city'
  | 'state'
  | 'postalCode'
  | 'country'
  | 'landmark'
  | 'deliveryInstructions'
  | 'isDefault'
>;

export type UpdateAddressInput = Partial<
  Omit<CreateAddressInput, 'userId' | 'type'>
> &
  Partial<Pick<Address, 'type'>>;

@Injectable()
export class AddressRepository {
  constructor(
    @InjectRepository(Address)
    private readonly repository: Repository<Address>,
  ) {}

  private repo(manager?: EntityManager): Repository<Address> {
    return manager ? manager.getRepository(Address) : this.repository;
  }

  async findAllByUserId(userId: string): Promise<Address[]> {
    return this.repository.find({
      where: { userId },
      order: { isDefault: 'DESC', updatedAt: 'DESC' },
    });
  }

  async findByIdForUser(
    id: string,
    userId: string,
    manager?: EntityManager,
  ): Promise<Address | null> {
    return this.repo(manager).findOne({ where: { id, userId } });
  }

  async countByUserAndType(
    userId: string,
    type: AddressType,
    manager?: EntityManager,
  ): Promise<number> {
    return this.repo(manager).count({ where: { userId, type } });
  }

  async findMostRecentByUserAndType(
    userId: string,
    type: AddressType,
    excludeId?: string,
    manager?: EntityManager,
  ): Promise<Address | null> {
    const query = this.repo(manager)
      .createQueryBuilder('address')
      .where('address.userId = :userId', { userId })
      .andWhere('address.type = :type', { type })
      .andWhere('address.deletedAt IS NULL')
      .orderBy('address.updatedAt', 'DESC');

    if (excludeId) {
      query.andWhere('address.id != :excludeId', { excludeId });
    }

    return query.getOne();
  }

  async create(
    data: CreateAddressInput,
    manager?: EntityManager,
  ): Promise<Address> {
    const address = this.repo(manager).create(data);

    return this.repo(manager).save(address);
  }

  async updateForUser(
    id: string,
    userId: string,
    data: UpdateAddressInput,
    manager?: EntityManager,
  ): Promise<Address | null> {
    const existing = await this.findByIdForUser(id, userId, manager);

    if (!existing) {
      return null;
    }

    Object.assign(existing, data);

    return this.repo(manager).save(existing);
  }

  async softDeleteForUser(
    id: string,
    userId: string,
    manager?: EntityManager,
  ): Promise<Address | null> {
    const existing = await this.findByIdForUser(id, userId, manager);

    if (!existing) {
      return null;
    }

    await this.repo(manager).softRemove(existing);

    return existing;
  }

  async clearDefaultForType(
    userId: string,
    type: AddressType,
    manager?: EntityManager,
    excludeId?: string,
  ): Promise<void> {
    const query = this.repo(manager)
      .createQueryBuilder()
      .update(Address)
      .set({ isDefault: false })
      .where('userId = :userId', { userId })
      .andWhere('type = :type', { type })
      .andWhere('isDefault = true')
      .andWhere('deletedAt IS NULL');

    if (excludeId) {
      query.andWhere('id != :excludeId', { excludeId });
    }

    await query.execute();
  }

  async setDefaultForUser(
    id: string,
    userId: string,
    manager?: EntityManager,
  ): Promise<Address | null> {
    const existing = await this.findByIdForUser(id, userId, manager);

    if (!existing) {
      return null;
    }

    existing.isDefault = true;

    return this.repo(manager).save(existing);
  }

  async hasDefaultForType(
    userId: string,
    type: AddressType,
    manager?: EntityManager,
  ): Promise<boolean> {
    const count = await this.repo(manager).count({
      where: { userId, type, isDefault: true, deletedAt: IsNull() },
    });

    return count > 0;
  }
}
