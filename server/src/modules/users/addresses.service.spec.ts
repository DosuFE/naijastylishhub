import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, QueryFailedError } from 'typeorm';

import { AddressType } from '../../common/enums/user.enum';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AuditLogService } from '../audit/audit-log.service';
import { AddressesService } from './addresses.service';
import { Address } from './entities/address.entity';
import { AddressRepository } from './repositories/address.repository';

describe('AddressesService (Phase 2.2.10.2)', () => {
  let service: AddressesService;
  let addressRepository: jest.Mocked<
    Pick<
      AddressRepository,
      | 'findAllByUserId'
      | 'findByIdForUser'
      | 'countByUserAndType'
      | 'hasDefaultForType'
      | 'findMostRecentByUserAndType'
      | 'create'
      | 'updateForUser'
      | 'softDeleteForUser'
      | 'clearDefaultForType'
      | 'setDefaultForUser'
    >
  >;
  let auditLogService: jest.Mocked<
    Pick<
      AuditLogService,
      | 'recordAfterMutation'
      | 'recordAddressCreated'
      | 'recordAddressUpdated'
      | 'recordAddressDeleted'
    >
  >;
  let dataSource: { transaction: jest.Mock };

  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '22222222-2222-2222-2222-222222222222';
  const addressId = '33333333-3333-3333-3333-333333333333';

  const actor: AuthenticatedUser = {
    id: userId,
    email: 'ada@example.com',
    role: Role.CUSTOMER,
  };

  const baseAddress = {
    id: addressId,
    userId,
    label: 'Home',
    type: AddressType.SHIPPING,
    recipientName: 'Ada Okafor',
    phone: '+2348031234567',
    alternatePhone: null,
    addressLine1: '12 Admiralty Way',
    addressLine2: null,
    city: 'Lekki',
    state: 'Lagos',
    postalCode: null,
    country: 'Nigeria',
    landmark: null,
    deliveryInstructions: null,
    isDefault: true,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-06-01T00:00:00.000Z'),
    deletedAt: null,
  } as Address;

  beforeEach(async () => {
    addressRepository = {
      findAllByUserId: jest.fn(),
      findByIdForUser: jest.fn(),
      countByUserAndType: jest.fn(),
      hasDefaultForType: jest.fn(),
      findMostRecentByUserAndType: jest.fn(),
      create: jest.fn(),
      updateForUser: jest.fn(),
      softDeleteForUser: jest.fn(),
      clearDefaultForType: jest.fn(),
      setDefaultForUser: jest.fn(),
    };

    auditLogService = {
      recordAfterMutation: jest.fn(async (write) => write()),
      recordAddressCreated: jest.fn().mockResolvedValue({ id: 'audit-id' }),
      recordAddressUpdated: jest.fn().mockResolvedValue({ id: 'audit-id' }),
      recordAddressDeleted: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    };

    dataSource = {
      transaction: jest.fn(async (callback) => callback({})),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AddressesService,
        { provide: AddressRepository, useValue: addressRepository },
        { provide: AuditLogService, useValue: auditLogService },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get(AddressesService);
  });

  it('lists addresses for the authenticated user', async () => {
    addressRepository.findAllByUserId.mockResolvedValue([baseAddress]);

    const result = await service.listAddresses(userId);

    expect(result).toHaveLength(1);
    expect(result[0]?.id).toBe(addressId);
    expect(addressRepository.findAllByUserId).toHaveBeenCalledWith(userId);
  });

  it('returns 404 when an address does not belong to the user', async () => {
    addressRepository.findByIdForUser.mockResolvedValue(null);

    await expect(service.getAddress(userId, addressId)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('creates the first address of a type as default', async () => {
    addressRepository.hasDefaultForType.mockResolvedValue(false);
    addressRepository.create.mockResolvedValue({
      ...baseAddress,
      isDefault: true,
    });

    const result = await service.createAddress(actor, {
      type: AddressType.SHIPPING,
      recipientName: 'Ada Okafor',
      phone: '08031234567',
      addressLine1: '12 Admiralty Way',
      city: 'Lekki',
      state: 'Lagos',
    });

    expect(result.isDefault).toBe(true);
    expect(addressRepository.clearDefaultForType).toHaveBeenCalled();
    expect(auditLogService.recordAddressCreated).toHaveBeenCalledWith(
      expect.objectContaining({ actor, addressId }),
    );
  });

  it('clears existing defaults inside a transaction when creating a default address', async () => {
    addressRepository.hasDefaultForType.mockResolvedValue(true);
    addressRepository.create.mockResolvedValue(baseAddress);

    await service.createAddress(actor, {
      type: AddressType.SHIPPING,
      recipientName: 'Ada Okafor',
      phone: '08031234567',
      addressLine1: '12 Admiralty Way',
      city: 'Lekki',
      state: 'Lagos',
      isDefault: true,
    });

    expect(dataSource.transaction).toHaveBeenCalled();
    expect(addressRepository.clearDefaultForType).toHaveBeenCalledWith(
      userId,
      AddressType.SHIPPING,
      expect.anything(),
    );
  });

  it('rejects an empty address update', async () => {
    addressRepository.findByIdForUser.mockResolvedValue(baseAddress);

    await expect(service.updateAddress(actor, addressId, {})).rejects.toThrow(
      BadRequestException,
    );
  });

  it('updates an owned address and writes audit from the JWT actor', async () => {
    const updated = { ...baseAddress, city: 'Victoria Island' };

    addressRepository.findByIdForUser
      .mockResolvedValueOnce(baseAddress)
      .mockResolvedValueOnce(baseAddress)
      .mockResolvedValueOnce(updated);
    addressRepository.updateForUser.mockResolvedValue(updated);

    const result = await service.updateAddress(actor, addressId, {
      city: 'Victoria Island',
    });

    expect(result.city).toBe('Victoria Island');
    expect(auditLogService.recordAddressUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        actor,
        addressId,
        before: expect.objectContaining({ city: 'Lekki' }),
        after: expect.objectContaining({ city: 'Victoria Island' }),
      }),
    );
  });

  it('returns 404 when updating a foreign address', async () => {
    addressRepository.findByIdForUser.mockResolvedValue(null);

    await expect(
      service.updateAddress(actor, addressId, { city: 'Ikeja' }),
    ).rejects.toThrow(NotFoundException);
  });

  it('soft deletes an owned address and records audit', async () => {
    addressRepository.findByIdForUser.mockResolvedValue({
      ...baseAddress,
      isDefault: false,
    });
    addressRepository.softDeleteForUser.mockResolvedValue(baseAddress);

    await service.deleteAddress(actor, addressId);

    expect(addressRepository.softDeleteForUser).toHaveBeenCalledWith(
      addressId,
      userId,
      expect.anything(),
    );
    expect(auditLogService.recordAddressDeleted).toHaveBeenCalledWith(
      expect.objectContaining({ actor, addressId }),
    );
  });

  it('promotes another address when deleting the current default', async () => {
    const replacementId = '44444444-4444-4444-4444-444444444444';

    addressRepository.findByIdForUser.mockResolvedValue(baseAddress);
    addressRepository.softDeleteForUser.mockResolvedValue(baseAddress);
    addressRepository.findMostRecentByUserAndType.mockResolvedValue({
      ...baseAddress,
      id: replacementId,
      isDefault: false,
    });

    await service.deleteAddress(actor, addressId);

    expect(addressRepository.setDefaultForUser).toHaveBeenCalledWith(
      replacementId,
      userId,
      expect.anything(),
    );
  });

  it('sets default inside a transaction', async () => {
    addressRepository.findByIdForUser.mockResolvedValue({
      ...baseAddress,
      isDefault: false,
    });
    addressRepository.setDefaultForUser.mockResolvedValue({
      ...baseAddress,
      isDefault: true,
    });

    const result = await service.setDefaultAddress(actor, addressId);

    expect(result.isDefault).toBe(true);
    expect(dataSource.transaction).toHaveBeenCalled();
    expect(addressRepository.clearDefaultForType).toHaveBeenCalled();
  });

  it('maps default unique violations to 409', async () => {
    addressRepository.hasDefaultForType.mockResolvedValue(false);
    addressRepository.create.mockRejectedValue(
      new QueryFailedError(
        'INSERT addresses',
        [],
        Object.assign(new Error('duplicate key'), { code: '23505' }),
      ),
    );

    await expect(
      service.createAddress(actor, {
        type: AddressType.SHIPPING,
        recipientName: 'Ada Okafor',
        phone: '08031234567',
        addressLine1: '12 Admiralty Way',
        city: 'Lekki',
        state: 'Lagos',
        isDefault: true,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('never scopes lookups to a client-supplied user id', async () => {
    addressRepository.findByIdForUser.mockResolvedValue(null);

    await expect(service.getAddress(otherUserId, addressId)).rejects.toThrow(
      NotFoundException,
    );

    expect(addressRepository.findByIdForUser).toHaveBeenCalledWith(
      addressId,
      otherUserId,
      undefined,
    );
  });
});
