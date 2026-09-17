import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { timestampColumn } from '../../../common/database/columns';
import { InventoryReservationStatus } from '../../../common/enums/inventory.enum';
import { ProductVariant } from '../../products/entities/product-variant.entity';

/**
 * Auditable reservation lifecycle. Variant `reservedStock` remains the runtime
 * source of truth; this table supports audit, expiry sweeps, and future
 * checkout idempotency without replacing variant-level accounting.
 */
@Entity('inventory_reservations')
@Index('idx_inventory_reservations_variant', ['variantId'])
@Index('idx_inventory_reservations_status_expires', ['status', 'expiresAt'])
@Index('idx_inventory_reservations_order', ['orderId'], {
  where: '"orderId" IS NOT NULL',
})
export class InventoryReservation extends BaseEntity {
  @Column({ type: 'uuid' })
  variantId: string;

  @ManyToOne(() => ProductVariant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'variantId' })
  variant: ProductVariant;

  @Column({ type: 'int' })
  quantity: number;

  /** Populated when checkout creates an order; optional in this phase. */
  @Column({ type: 'uuid', nullable: true })
  orderId: string | null;

  @Column({
    type: 'enum',
    enum: InventoryReservationStatus,
    default: InventoryReservationStatus.ACTIVE,
  })
  status: InventoryReservationStatus;

  @Column(timestampColumn({ nullable: true }))
  expiresAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  releasedAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  committedAt: Date | null;
}
