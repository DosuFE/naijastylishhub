import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { OrderStatus } from '../../../common/enums/order.enum';
import { Order } from './order.entity';

/** Append-only trail of every lifecycle transition on an order. */
@Entity('order_status_history')
@Index('idx_order_history_order', ['orderId', 'createdAt'])
export class OrderStatusHistory extends BaseEntity {
  @Column({ type: 'uuid' })
  orderId: string;

  @ManyToOne(() => Order, (order) => order.statusHistory, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'orderId' })
  order: Order;

  @Column({ type: 'enum', enum: OrderStatus, nullable: true })
  fromStatus: OrderStatus | null;

  @Column({ type: 'enum', enum: OrderStatus })
  toStatus: OrderStatus;

  /** Null when the transition was made by the system (e.g. a payment webhook). */
  @Column({ type: 'uuid', nullable: true })
  changedById: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note: string | null;
}
