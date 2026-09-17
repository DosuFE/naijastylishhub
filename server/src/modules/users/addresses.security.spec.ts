import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DataSource, QueryFailedError } from 'typeorm';

import { AddressType } from '../../common/enums/user.enum';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AuditLogService } from '../audit/audit-log.service';
import { AddressesService } from './addresses.service';
import { Address } from './entities/address.entity';
import { AddressRepository } from './repositories/address.repository';

/**
 * Phase 2.2.10.5 — address IDOR and default-address security regressions.
 * Uses real AddressesService with mocked persistence (authorization.security pattern).
 */
describe('AddressesService — security (Phase 2.2.10.5)', () => {
  let service: AddressesService;
  let addressRepository: jest.Mocked<
    Pick<
      AddressRepository,
      | 'findByIdForUser'
      | 'softDeleteForUser'
      | 'findMostRecentByUserAndType'
      | 'clearDefaultForType'
      | 'setDefaultForUser'
      | 'hasDefaultForType'
      | 'create'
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
  let transactionManager: object;

  const userId = '11111111-1111-1111-1111-111111111111';
  const foreignAddressId = '99999999-9999-9999-9999-999999999999';

  const actor: AuthenticatedUser = {
    id: userId,
    email: 'ada@example.com',
    role: Role.CUSTOMER,
  };

  const ownedAddress = {
    id: '33333333-3333-3333-3333-333333333333',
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
    isDefault: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  } as Address;

  beforeEach(async () => {
    transactionManager = {};

    addressRepository = {
      findByIdForUser: jest.fn(),
      softDeleteForUser: jest.fn(),
      findMostRecentByUserAndType: jest.fn(),
      clearDefaultForType: jest.fn(),
      setDefaultForUser: jest.fn(),
      hasDefaultForType: jest.fn(),
      create: jest.fn(),
    };

    auditLogService = {
      recordAfterMutation: jest.fn(async (write) => write()),
      recordAddressCreated: jest.fn().mockResolvedValue({ id: 'audit-id' }),
      recordAddressUpdated: jest.fn().mockResolvedValue({ id: 'audit-id' }),
      recordAddressDeleted: jest.fn().mockResolvedValue({ id: 'audit-id' }),
    };

    const dataSource = {
      transaction: jest.fn(async (callback) => callback(transactionManager)),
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

  it('returns 404 when deleting a foreign-owned address (IDOR)', async () => {
    addressRepository.findByIdForUser.mockResolvedValue(null);

    await expect(
      service.deleteAddress(actor, foreignAddressId),
    ).rejects.toThrow(NotFoundException);

    expect(addressRepository.softDeleteForUser).not.toHaveBeenCalled();
    expect(auditLogService.recordAddressDeleted).not.toHaveBeenCalled();
  });

  it('returns 404 when setting default on a foreign-owned address (IDOR)', async () => {
    addressRepository.findByIdForUser.mockResolvedValue(null);

    await expect(
      service.setDefaultAddress(actor, foreignAddressId),
    ).rejects.toThrow(NotFoundException);

    expect(addressRepository.setDefaultForUser).not.toHaveBeenCalled();
    expect(auditLogService.recordAddressUpdated).not.toHaveBeenCalled();
  });

  it('uses the JWT actor id for delete mutations, never a client-supplied user id', async () => {
    addressRepository.findByIdForUser.mockResolvedValue(ownedAddress);
    addressRepository.softDeleteForUser.mockResolvedValue(ownedAddress);

    await service.deleteAddress(actor, ownedAddress.id);

    expect(addressRepository.softDeleteForUser).toHaveBeenCalledWith(
      ownedAddress.id,
      actor.id,
      expect.anything(),
    );
    expect(auditLogService.recordAddressDeleted).toHaveBeenCalledWith(
      expect.objectContaining({
        actor: expect.objectContaining({ id: actor.id }),
      }),
    );
  });

  it('clears competing defaults inside a transaction before promoting a new default', async () => {
    addressRepository.findByIdForUser.mockResolvedValue({
      ...ownedAddress,
      isDefault: false,
    });
    addressRepository.setDefaultForUser.mockResolvedValue({
      ...ownedAddress,
      isDefault: true,
    });

    await service.setDefaultAddress(actor, ownedAddress.id);

    expect(addressRepository.clearDefaultForType).toHaveBeenCalledWith(
      actor.id,
      AddressType.SHIPPING,
      transactionManager,
      ownedAddress.id,
    );
    expect(addressRepository.setDefaultForUser).toHaveBeenCalledWith(
      ownedAddress.id,
      actor.id,
      transactionManager,
    );
  });

  it('maps concurrent default unique violations to 409', async () => {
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
    ).rejects.toThrow('Another default address already exists');
  });
});
