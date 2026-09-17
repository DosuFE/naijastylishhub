import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';

import { InventoryReservationStatus } from '../../common/enums/inventory.enum';
import { ProductListCacheService } from '../products/product-list-cache.service';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { OrderItem } from '../orders/entities/order-item.entity';
import { InventoryReservation } from './entities/inventory-reservation.entity';
import {
  InsufficientStockException,
  InvalidQuantityException,
  InvalidReservationException,
  VariantInactiveException,
  VariantNotFoundException,
} from './exceptions/inventory.exceptions';
import {
  InventoryReservationItem,
  InventoryReservationMutationInput,
  InventoryReservationRecord,
  InventoryReservationResult,
  InventoryVariantSnapshot,
} from './types/inventory.types';
import {
  isInventoryConstrained,
  rollupProductInventory,
  sortByVariantId,
} from './utils/inventory.util';

@Injectable()
export class InventoryService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly productListCache: ProductListCacheService,
  ) {}

  async reserve(
    items: InventoryReservationItem[],
    manager?: EntityManager,
  ): Promise<InventoryReservationResult> {
    this.assertValidItems(items);

    const execute = async (em: EntityManager) =>
      this.reserveWithinTransaction(em, items);

    const result = manager
      ? await execute(manager)
      : await this.dataSource.transaction(execute);

    if (!manager) {
      await this.productListCache.invalidate();
    }

    return result;
  }

  async release(
    input: InventoryReservationMutationInput,
    manager?: EntityManager,
  ): Promise<InventoryReservationResult> {
    const execute = async (em: EntityManager) =>
      this.releaseWithinTransaction(em, input.reservationIds);

    const result = manager
      ? await execute(manager)
      : await this.dataSource.transaction(execute);

    if (!manager) {
      await this.productListCache.invalidate();
    }

    return result;
  }

  /**
   * Ensures order line inventory is committed before payment settlement completes.
   * Commits active reservations when present; re-reserves and commits when prior
   * reservations were released or expired but stock is still available.
   */
  async secureInventoryForOrderSettlement(
    manager: EntityManager,
    orderId: string,
  ): Promise<void> {
    const orderItems = await manager.find(OrderItem, {
      where: { orderId },
      order: { variantId: 'ASC' },
    });

    const requiredByVariant = new Map<string, number>();

    for (const item of orderItems) {
      if (!item.variantId) {
        continue;
      }

      requiredByVariant.set(
        item.variantId,
        (requiredByVariant.get(item.variantId) ?? 0) + item.quantity,
      );
    }

    if (requiredByVariant.size === 0) {
      return;
    }

    const reservations = await manager
      .createQueryBuilder(InventoryReservation, 'reservation')
      .setLock('pessimistic_write')
      .where('reservation.orderId = :orderId', { orderId })
      .orderBy('reservation.variantId', 'ASC')
      .getMany();

    const committedByVariant = new Map<string, number>();
    const activeReservationIds: string[] = [];

    for (const reservation of reservations) {
      if (reservation.status === InventoryReservationStatus.COMMITTED) {
        committedByVariant.set(
          reservation.variantId,
          (committedByVariant.get(reservation.variantId) ?? 0) +
            reservation.quantity,
        );
      } else if (reservation.status === InventoryReservationStatus.ACTIVE) {
        activeReservationIds.push(reservation.id);
      }
    }

    if (this.isInventoryRequirementMet(requiredByVariant, committedByVariant)) {
      return;
    }

    if (activeReservationIds.length) {
      await this.commitWithinTransaction(manager, activeReservationIds);

      for (const reservation of reservations) {
        if (!activeReservationIds.includes(reservation.id)) {
          continue;
        }

        committedByVariant.set(
          reservation.variantId,
          (committedByVariant.get(reservation.variantId) ?? 0) +
            reservation.quantity,
        );
      }
    }

    if (this.isInventoryRequirementMet(requiredByVariant, committedByVariant)) {
      return;
    }

    const reserveItems: InventoryReservationItem[] = [];

    for (const [variantId, requiredQty] of requiredByVariant) {
      const committedQty = committedByVariant.get(variantId) ?? 0;
      const missingQty = requiredQty - committedQty;

      if (missingQty > 0) {
        reserveItems.push({
          variantId,
          quantity: missingQty,
          orderId,
        });
      }
    }

    if (!reserveItems.length) {
      return;
    }

    const reserved = await this.reserveWithinTransaction(manager, reserveItems);

    await this.commitWithinTransaction(
      manager,
      reserved.reservations.map((reservation) => reservation.id),
    );
  }

  async commit(
    input: InventoryReservationMutationInput,
    manager?: EntityManager,
  ): Promise<InventoryReservationResult> {
    const execute = async (em: EntityManager) =>
      this.commitWithinTransaction(em, input.reservationIds);

    const result = manager
      ? await execute(manager)
      : await this.dataSource.transaction(execute);

    if (!manager) {
      await this.productListCache.invalidate();
    }

    return result;
  }

  private isInventoryRequirementMet(
    requiredByVariant: Map<string, number>,
    committedByVariant: Map<string, number>,
  ): boolean {
    for (const [variantId, requiredQty] of requiredByVariant) {
      if ((committedByVariant.get(variantId) ?? 0) < requiredQty) {
        return false;
      }
    }

    return true;
  }

  private assertValidItems(items: InventoryReservationItem[]): void {
    if (!items.length) {
      throw new InvalidQuantityException();
    }

    for (const item of items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new InvalidQuantityException(item.variantId);
      }
    }
  }

  private async reserveWithinTransaction(
    manager: EntityManager,
    items: InventoryReservationItem[],
  ): Promise<InventoryReservationResult> {
    const sortedItems = sortByVariantId(items);
    const snapshots = await this.loadAndLockVariants(
      manager,
      sortedItems.map((item) => item.variantId),
    );

    const reservations: InventoryReservationRecord[] = [];
    const affectedProductIds = new Set<string>();

    for (const item of sortedItems) {
      const snapshot = snapshots.get(item.variantId);

      if (!snapshot) {
        throw new VariantNotFoundException(item.variantId);
      }

      if (!snapshot.isActive) {
        throw new VariantInactiveException(item.variantId);
      }

      if (isInventoryConstrained(snapshot.fulfilmentType)) {
        await this.atomicReserveVariant(manager, item.variantId, item.quantity);
      }

      const reservation = await this.createReservationRecord(manager, item);
      reservations.push(this.toReservationRecord(reservation));
      affectedProductIds.add(snapshot.productId);
    }

    await rollupProductInventory(manager, affectedProductIds);

    return { reservations };
  }

  private async releaseWithinTransaction(
    manager: EntityManager,
    reservationIds: string[],
  ): Promise<InventoryReservationResult> {
    const reservations = await this.loadActiveReservationsForUpdate(
      manager,
      reservationIds,
    );

    const snapshots = await this.loadAndLockVariants(
      manager,
      reservations.map((reservation) => reservation.variantId),
    );

    const affectedProductIds = new Set<string>();
    const released: InventoryReservationRecord[] = [];

    for (const reservation of reservations) {
      const snapshot = snapshots.get(reservation.variantId);

      if (!snapshot) {
        throw new VariantNotFoundException(reservation.variantId);
      }

      if (isInventoryConstrained(snapshot.fulfilmentType)) {
        await this.atomicReleaseVariant(
          manager,
          reservation.variantId,
          reservation.quantity,
        );
      }

      reservation.status = InventoryReservationStatus.RELEASED;
      reservation.releasedAt = new Date();
      await manager.save(InventoryReservation, reservation);

      released.push(this.toReservationRecord(reservation));
      affectedProductIds.add(snapshot.productId);
    }

    await rollupProductInventory(manager, affectedProductIds);

    return { reservations: released };
  }

  private async commitWithinTransaction(
    manager: EntityManager,
    reservationIds: string[],
  ): Promise<InventoryReservationResult> {
    const reservations = await this.loadActiveReservationsForUpdate(
      manager,
      reservationIds,
    );

    const snapshots = await this.loadAndLockVariants(
      manager,
      reservations.map((reservation) => reservation.variantId),
    );

    const affectedProductIds = new Set<string>();
    const committed: InventoryReservationRecord[] = [];

    for (const reservation of reservations) {
      const snapshot = snapshots.get(reservation.variantId);

      if (!snapshot) {
        throw new VariantNotFoundException(reservation.variantId);
      }

      if (isInventoryConstrained(snapshot.fulfilmentType)) {
        await this.atomicCommitVariant(
          manager,
          reservation.variantId,
          reservation.quantity,
        );
      }

      reservation.status = InventoryReservationStatus.COMMITTED;
      reservation.committedAt = new Date();
      await manager.save(InventoryReservation, reservation);

      committed.push(this.toReservationRecord(reservation));
      affectedProductIds.add(snapshot.productId);
    }

    await rollupProductInventory(manager, affectedProductIds);

    return { reservations: committed };
  }

  private async loadAndLockVariants(
    manager: EntityManager,
    variantIds: string[],
  ): Promise<Map<string, InventoryVariantSnapshot>> {
    const uniqueVariantIds = [...new Set(variantIds)].sort((left, right) =>
      left.localeCompare(right),
    );

    if (!uniqueVariantIds.length) {
      return new Map();
    }

    const rows: unknown = await manager.query(
      `
        SELECT
          variant.id,
          variant."productId" AS "productId",
          variant.stock,
          variant."reservedStock" AS "reservedStock",
          variant."isActive" AS "isActive",
          product."fulfilmentType" AS "fulfilmentType"
        FROM product_variants AS variant
        INNER JOIN products AS product ON product.id = variant."productId"
        WHERE variant.id = ANY($1::uuid[])
        ORDER BY variant.id ASC
        FOR UPDATE OF variant
      `,
      [uniqueVariantIds],
    );

    if (!Array.isArray(rows)) {
      return new Map();
    }

    const snapshots = new Map<string, InventoryVariantSnapshot>();

    for (const row of rows) {
      const snapshot = this.mapVariantRow(row);
      snapshots.set(snapshot.id, snapshot);
    }

    return snapshots;
  }

  private mapVariantRow(row: unknown): InventoryVariantSnapshot {
    const record = row as Record<string, unknown>;

    return {
      id: String(record.id),
      productId: String(record.productId ?? record.productid),
      stock: Number(record.stock),
      reservedStock: Number(record.reservedStock ?? record.reservedstock),
      isActive: Boolean(record.isActive ?? record.isactive),
      fulfilmentType: String(record.fulfilmentType ?? record.fulfilmenttype),
    };
  }

  private async atomicReserveVariant(
    manager: EntityManager,
    variantId: string,
    quantity: number,
  ): Promise<void> {
    const result = await manager
      .createQueryBuilder()
      .update(ProductVariant)
      .set({
        reservedStock: () => `"reservedStock" + ${quantity}`,
        updatedAt: () => 'NOW()',
      })
      .where('id = :variantId', { variantId })
      .andWhere('"isActive" = true')
      .andWhere('(stock - "reservedStock") >= :quantity', { quantity })
      .execute();

    if (result.affected !== 1) {
      throw new InsufficientStockException(variantId);
    }
  }

  private async atomicReleaseVariant(
    manager: EntityManager,
    variantId: string,
    quantity: number,
  ): Promise<void> {
    const result = await manager
      .createQueryBuilder()
      .update(ProductVariant)
      .set({
        reservedStock: () => `"reservedStock" - ${quantity}`,
        updatedAt: () => 'NOW()',
      })
      .where('id = :variantId', { variantId })
      .andWhere('"reservedStock" >= :quantity', { quantity })
      .execute();

    if (result.affected !== 1) {
      throw new InvalidReservationException(
        'Cannot release more stock than is currently reserved',
        variantId,
      );
    }
  }

  private async atomicCommitVariant(
    manager: EntityManager,
    variantId: string,
    quantity: number,
  ): Promise<void> {
    const result = await manager
      .createQueryBuilder()
      .update(ProductVariant)
      .set({
        stock: () => `stock - ${quantity}`,
        reservedStock: () => `"reservedStock" - ${quantity}`,
        updatedAt: () => 'NOW()',
      })
      .where('id = :variantId', { variantId })
      .andWhere('"reservedStock" >= :quantity', { quantity })
      .andWhere('stock >= :quantity', { quantity })
      .execute();

    if (result.affected !== 1) {
      throw new InvalidReservationException(
        'Cannot commit more stock than is currently reserved',
        variantId,
      );
    }
  }

  private async createReservationRecord(
    manager: EntityManager,
    item: InventoryReservationItem,
  ): Promise<InventoryReservation> {
    const reservation = manager.create(InventoryReservation, {
      variantId: item.variantId,
      quantity: item.quantity,
      orderId: item.orderId ?? null,
      expiresAt: item.expiresAt ?? null,
      status: InventoryReservationStatus.ACTIVE,
    });

    return manager.save(InventoryReservation, reservation);
  }

  private async loadActiveReservationsForUpdate(
    manager: EntityManager,
    reservationIds: string[],
  ): Promise<InventoryReservation[]> {
    const uniqueIds = [...new Set(reservationIds)];

    if (!uniqueIds.length) {
      throw new InvalidReservationException(
        'At least one reservation id is required',
      );
    }

    const reservations = await manager
      .createQueryBuilder(InventoryReservation, 'reservation')
      .setLock('pessimistic_write')
      .where('reservation.id IN (:...ids)', { ids: uniqueIds })
      .orderBy('reservation.variantId', 'ASC')
      .getMany();

    if (reservations.length !== uniqueIds.length) {
      throw new InvalidReservationException(
        'One or more reservations were not found',
      );
    }

    for (const reservation of reservations) {
      if (reservation.status !== InventoryReservationStatus.ACTIVE) {
        throw new InvalidReservationException(
          `Reservation ${reservation.id} is not active`,
          reservation.id,
        );
      }
    }

    return reservations;
  }

  private toReservationRecord(
    reservation: InventoryReservation,
  ): InventoryReservationRecord {
    return {
      id: reservation.id,
      variantId: reservation.variantId,
      quantity: reservation.quantity,
      status: reservation.status,
      orderId: reservation.orderId,
      expiresAt: reservation.expiresAt,
    };
  }
}
