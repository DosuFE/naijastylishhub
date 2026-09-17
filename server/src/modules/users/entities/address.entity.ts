import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { DEFAULT_COUNTRY } from '../../../common/constants/nigeria.constant';
import { AddressType } from '../../../common/enums/user.enum';
import { User } from './user.entity';

@Entity('addresses')
@Index('idx_addresses_user', ['userId'])
// A user may only have one default address per type.
@Index('idx_addresses_default', ['userId', 'type'], {
  unique: true,
  where: '"isDefault" = true AND "deletedAt" IS NULL',
})
export class Address extends SoftDeletableEntity {
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.addresses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  /** Customer-facing nickname, e.g. "Home", "Shop in Balogun". */
  @Column({ type: 'varchar', length: 60, nullable: true })
  label: string | null;

  @Column({ type: 'enum', enum: AddressType, default: AddressType.SHIPPING })
  type: AddressType;

  @Column({ type: 'varchar', length: 150 })
  recipientName: string;

  @Column({ type: 'varchar', length: 30 })
  phone: string;

  @Column({ type: 'varchar', length: 30, nullable: true })
  alternatePhone: string | null;

  @Column({ type: 'varchar', length: 255 })
  addressLine1: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  addressLine2: string | null;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  /** One of `NIGERIAN_STATES` when country is Nigeria. */
  @Column({ type: 'varchar', length: 100 })
  state: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  postalCode: string | null;

  @Column({ type: 'varchar', length: 100, default: DEFAULT_COUNTRY })
  country: string;

  /** Nigerian deliveries are frequently found by landmark, not street number. */
  @Column({ type: 'varchar', length: 255, nullable: true })
  landmark: string | null;

  @Column({ type: 'text', nullable: true })
  deliveryInstructions: string | null;

  @Column({ type: 'boolean', default: false })
  isDefault: boolean;
}
