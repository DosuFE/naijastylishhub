import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { timestampColumn } from '../../../common/database/columns';
import {
  NotificationChannel,
  NotificationStatus,
  NotificationType,
} from '../../../common/enums/notification.enum';
import { User } from '../../users/entities/user.entity';

@Entity('notifications')
@Index('idx_notifications_user', ['userId', 'createdAt'])
// Powers the unread badge without scanning the user's whole history.
@Index('idx_notifications_unread', ['userId', 'readAt'], {
  where: '"readAt" IS NULL',
})
@Index('idx_notifications_status', ['status'])
export class Notification extends BaseEntity {
  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (user) => user.notifications, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'enum', enum: NotificationType })
  type: NotificationType;

  @Column({
    type: 'enum',
    enum: NotificationChannel,
    default: NotificationChannel.IN_APP,
  })
  channel: NotificationChannel;

  @Column({
    type: 'enum',
    enum: NotificationStatus,
    default: NotificationStatus.QUEUED,
  })
  status: NotificationStatus;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text' })
  body: string;

  /** Deep-link target in the client, e.g. `/account/orders/NSH-4K2P9QXA`. */
  @Column({ type: 'varchar', length: 500, nullable: true })
  actionUrl: string | null;

  /** Id of the order/payment/complaint this notification refers to. */
  @Column({ type: 'uuid', nullable: true })
  referenceId: string | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  @Column(timestampColumn({ nullable: true }))
  sentAt: Date | null;

  @Column(timestampColumn({ nullable: true }))
  readAt: Date | null;

  @Column({ type: 'int', default: 0 })
  attemptCount: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  failureReason: string | null;
}
