import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';

import { SoftDeletableEntity } from '../../../common/database/base.entity';
import { timestampColumn } from '../../../common/database/columns';
import {
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from '../../../common/enums/complaint.enum';
import { Order } from '../../orders/entities/order.entity';
import { User } from '../../users/entities/user.entity';
import { ComplaintMessage } from './complaint-message.entity';

@Entity('complaints')
@Index('idx_complaints_reference', ['reference'], { unique: true })
@Index('idx_complaints_user', ['userId', 'createdAt'])
@Index('idx_complaints_status', ['status', 'priority'])
@Index('idx_complaints_assignee', ['assignedToId'])
export class Complaint extends SoftDeletableEntity {
  /** Ticket number shown to the customer, e.g. `NSHC-7QW2M4KP`. */
  @Column({ type: 'varchar', length: 20, unique: true })
  reference: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.complaints, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid', nullable: true })
  orderId: string | null;

  @ManyToOne(() => Order, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'orderId' })
  order: Order | null;

  /** Staff member currently handling the ticket. */
  @Column({ type: 'uuid', nullable: true })
  assignedToId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'assignedToId' })
  assignedTo: User | null;

  @Column({ type: 'enum', enum: ComplaintCategory })
  category: ComplaintCategory;

  @Column({
    type: 'enum',
    enum: ComplaintStatus,
    default: ComplaintStatus.OPEN,
  })
  status: ComplaintStatus;

  @Column({
    type: 'enum',
    enum: ComplaintPriority,
    default: ComplaintPriority.MEDIUM,
  })
  priority: ComplaintPriority;

  @Column({ type: 'varchar', length: 200 })
  subject: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  attachmentUrls: string[];

  // ---------- SLA tracking ----------

  @Column(timestampColumn({ nullable: true }))
  firstResponseAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  lastCustomerReplyAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  escalatedAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  resolvedAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  closedAt: Date | null;

  @Column({ type: 'text', nullable: true })
  resolutionNote: string | null;

  /** 1–5 satisfaction score collected after resolution. */
  @Column({ type: 'smallint', nullable: true })
  satisfactionRating: number | null;

  @OneToMany(() => ComplaintMessage, (message) => message.complaint, {
    cascade: true,
  })
  messages: ComplaintMessage[];
}
