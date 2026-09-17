import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';

import { DEFAULT_COUNTRY } from '../../common/constants/nigeria.constant';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { normalizeNigerianPhone } from '../../common/utils/phone.util';
import { AddressType } from '../../common/enums/user.enum';
import { AuditLogService } from '../audit/audit-log.service';
import type { AuditRequestMetadata } from '../audit/types/audit-log.types';
import { captureAddressAuditState } from '../audit/utils/audit-snapshot.util';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { Address } from './entities/address.entity';
import {
  AddressRepository,
  CreateAddressInput,
  UpdateAddressInput,
} from './repositories/address.repository';
import { AddressResponse } from './types/address-response.type';
import { toAddressResponse } from './utils/to-address-response.util';

const PG_UNIQUE_VIOLATION = '23505';

@Injectable()
export class AddressesService {
  constructor(
    private readonly addressRepository: AddressRepository,
    private readonly auditLogService: AuditLogService,
    private readonly dataSource: DataSource,
  ) {}

  async listAddresses(userId: string): Promise<AddressResponse[]> {
    const addresses = await this.addressRepository.findAllByUserId(userId);

    return addresses.map(toAddressResponse);
  }

  async getAddress(
    userId: string,
    addressId: string,
  ): Promise<AddressResponse> {
    const address = await this.requireAddressForUser(addressId, userId);

    return toAddressResponse(address);
  }

  async createAddress(
    actor: AuthenticatedUser,
    dto: CreateAddressDto,
    metadata?: AuditRequestMetadata,
  ): Promise<AddressResponse> {
    const payload = this.toCreateInput(actor.id, dto);
    const shouldDefault =
      payload.isDefault ||
      !(await this.addressRepository.hasDefaultForType(actor.id, payload.type));

    payload.isDefault = shouldDefault;

    let created: Address;

    try {
      created = await this.dataSource.transaction(async (manager) => {
        if (payload.isDefault) {
          await this.addressRepository.clearDefaultForType(
            actor.id,
            payload.type,
            manager,
          );
        }

        return this.addressRepository.create(payload, manager);
      });
    } catch (error) {
      this.rethrowDefaultConflict(error);

      throw error;
    }

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordAddressCreated({
        actor,
        addressId: created.id,
        after: captureAddressAuditState(created),
        metadata,
      }),
    );

    return toAddressResponse(created);
  }

  async updateAddress(
    actor: AuthenticatedUser,
    addressId: string,
    dto: UpdateAddressDto,
    metadata?: AuditRequestMetadata,
  ): Promise<AddressResponse> {
    if (!this.hasAddressChanges(dto)) {
      throw new BadRequestException(
        'At least one address field must be provided',
      );
    }

    const existing = await this.requireAddressForUser(addressId, actor.id);
    const before = captureAddressAuditState(existing);
    const update = this.buildAddressUpdate(existing, dto);

    if (Object.keys(update).length === 0) {
      throw new BadRequestException('No address changes to apply');
    }

    const targetType = update.type ?? existing.type;
    const shouldSetDefault = update.isDefault === true;

    let updated: Address;

    try {
      updated = await this.dataSource.transaction(async (manager) => {
        const current = await this.requireAddressForUser(
          addressId,
          actor.id,
          manager,
        );

        if (shouldSetDefault) {
          await this.addressRepository.clearDefaultForType(
            actor.id,
            targetType,
            manager,
            addressId,
          );
        }

        if (
          update.type !== undefined &&
          update.type !== current.type &&
          current.isDefault
        ) {
          const replacementOnOldType =
            await this.addressRepository.findMostRecentByUserAndType(
              actor.id,
              current.type,
              addressId,
              manager,
            );

          if (replacementOnOldType) {
            await this.addressRepository.setDefaultForUser(
              replacementOnOldType.id,
              actor.id,
              manager,
            );
          }
        }

        const saved = await this.addressRepository.updateForUser(
          addressId,
          actor.id,
          update,
          manager,
        );

        if (!saved) {
          throw new NotFoundException('Address not found');
        }

        if (
          update.isDefault === false &&
          current.isDefault &&
          !(await this.addressRepository.hasDefaultForType(
            actor.id,
            targetType,
            manager,
          ))
        ) {
          const replacement =
            await this.addressRepository.findMostRecentByUserAndType(
              actor.id,
              targetType,
              addressId,
              manager,
            );

          if (replacement) {
            await this.addressRepository.setDefaultForUser(
              replacement.id,
              actor.id,
              manager,
            );
          }
        }

        return this.requireAddressForUser(addressId, actor.id, manager);
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.rethrowDefaultConflict(error);

      throw error;
    }

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordAddressUpdated({
        actor,
        addressId: updated.id,
        before,
        after: captureAddressAuditState(updated),
        metadata,
      }),
    );

    return toAddressResponse(updated);
  }

  async deleteAddress(
    actor: AuthenticatedUser,
    addressId: string,
    metadata?: AuditRequestMetadata,
  ): Promise<void> {
    const existing = await this.requireAddressForUser(addressId, actor.id);
    const before = captureAddressAuditState(existing);
    const wasDefault = existing.isDefault;
    const addressType = existing.type;

    await this.dataSource.transaction(async (manager) => {
      const deleted = await this.addressRepository.softDeleteForUser(
        addressId,
        actor.id,
        manager,
      );

      if (!deleted) {
        throw new NotFoundException('Address not found');
      }

      if (wasDefault) {
        const replacement =
          await this.addressRepository.findMostRecentByUserAndType(
            actor.id,
            addressType,
            addressId,
            manager,
          );

        if (replacement) {
          await this.addressRepository.clearDefaultForType(
            actor.id,
            addressType,
            manager,
          );
          await this.addressRepository.setDefaultForUser(
            replacement.id,
            actor.id,
            manager,
          );
        }
      }
    });

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordAddressDeleted({
        actor,
        addressId,
        before,
        metadata,
      }),
    );
  }

  async setDefaultAddress(
    actor: AuthenticatedUser,
    addressId: string,
    metadata?: AuditRequestMetadata,
  ): Promise<AddressResponse> {
    const existing = await this.requireAddressForUser(addressId, actor.id);
    const before = captureAddressAuditState(existing);

    if (existing.isDefault) {
      return toAddressResponse(existing);
    }

    let updated: Address;

    try {
      updated = await this.dataSource.transaction(async (manager) => {
        const current = await this.requireAddressForUser(
          addressId,
          actor.id,
          manager,
        );

        await this.addressRepository.clearDefaultForType(
          actor.id,
          current.type,
          manager,
          addressId,
        );

        const saved = await this.addressRepository.setDefaultForUser(
          addressId,
          actor.id,
          manager,
        );

        if (!saved) {
          throw new NotFoundException('Address not found');
        }

        return saved;
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }

      this.rethrowDefaultConflict(error);

      throw error;
    }

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordAddressUpdated({
        actor,
        addressId: updated.id,
        before,
        after: captureAddressAuditState(updated),
        metadata,
      }),
    );

    return toAddressResponse(updated);
  }

  private async requireAddressForUser(
    addressId: string,
    userId: string,
    manager?: import('typeorm').EntityManager,
  ): Promise<Address> {
    const address = await this.addressRepository.findByIdForUser(
      addressId,
      userId,
      manager,
    );

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    return address;
  }

  private toCreateInput(
    userId: string,
    dto: CreateAddressDto,
  ): CreateAddressInput {
    const phone = this.normalizeRequiredPhone(dto.phone);
    const alternatePhone =
      dto.alternatePhone !== undefined
        ? this.normalizeOptionalPhone(dto.alternatePhone)
        : null;

    return {
      userId,
      label: dto.label?.trim() ?? null,
      type: dto.type,
      recipientName: dto.recipientName.trim(),
      phone,
      alternatePhone,
      addressLine1: dto.addressLine1.trim(),
      addressLine2: dto.addressLine2?.trim() ?? null,
      city: dto.city.trim(),
      state: dto.state.trim(),
      postalCode: dto.postalCode?.trim() ?? null,
      country: dto.country?.trim() || DEFAULT_COUNTRY,
      landmark: dto.landmark?.trim() ?? null,
      deliveryInstructions: dto.deliveryInstructions?.trim() ?? null,
      isDefault: dto.isDefault ?? false,
    };
  }

  private buildAddressUpdate(
    existing: Address,
    dto: UpdateAddressDto,
  ): UpdateAddressInput {
    const update: UpdateAddressInput = {};

    if (dto.label !== undefined) {
      update.label = dto.label.trim() || null;
    }

    if (dto.type !== undefined) {
      update.type = dto.type;
    }

    if (dto.recipientName !== undefined) {
      update.recipientName = dto.recipientName.trim();
    }

    if (dto.phone !== undefined) {
      update.phone = this.normalizeRequiredPhone(dto.phone);
    }

    if (dto.alternatePhone !== undefined) {
      update.alternatePhone = this.normalizeOptionalPhone(dto.alternatePhone);
    }

    if (dto.addressLine1 !== undefined) {
      update.addressLine1 = dto.addressLine1.trim();
    }

    if (dto.addressLine2 !== undefined) {
      update.addressLine2 = dto.addressLine2.trim() || null;
    }

    if (dto.city !== undefined) {
      update.city = dto.city.trim();
    }

    if (dto.state !== undefined) {
      update.state = dto.state.trim();
    }

    if (dto.postalCode !== undefined) {
      update.postalCode = dto.postalCode.trim() || null;
    }

    if (dto.country !== undefined) {
      update.country = dto.country.trim() || DEFAULT_COUNTRY;
    }

    if (dto.landmark !== undefined) {
      update.landmark = dto.landmark.trim() || null;
    }

    if (dto.deliveryInstructions !== undefined) {
      update.deliveryInstructions = dto.deliveryInstructions.trim() || null;
    }

    if (dto.isDefault !== undefined) {
      update.isDefault = dto.isDefault;
    }

    if (
      update.type !== undefined &&
      update.type !== existing.type &&
      dto.isDefault === undefined
    ) {
      update.isDefault = false;
    }

    return update;
  }

  private hasAddressChanges(dto: UpdateAddressDto): boolean {
    return Object.values(dto).some((value) => value !== undefined);
  }

  private normalizeRequiredPhone(phone: string): string {
    const normalized = normalizeNigerianPhone(phone);

    if (!normalized) {
      throw new BadRequestException(
        'Please provide a valid Nigerian phone number',
      );
    }

    return normalized;
  }

  private normalizeOptionalPhone(phone: string): string | null {
    if (!phone.trim()) {
      return null;
    }

    return this.normalizeRequiredPhone(phone);
  }

  private rethrowDefaultConflict(error: unknown): void {
    if (this.isDefaultUniqueViolation(error)) {
      throw new ConflictException(
        'Another default address already exists for this address type',
      );
    }
  }

  private isDefaultUniqueViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverCode = (error.driverError as { code?: string } | undefined)
      ?.code;

    const code = (error as unknown as { code?: string }).code ?? driverCode;

    return code === PG_UNIQUE_VIOLATION;
  }
}
