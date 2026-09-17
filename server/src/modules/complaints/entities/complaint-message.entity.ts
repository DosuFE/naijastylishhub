import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { ComplaintAuthorType } from '../../../common/enums/complaint.enum';
import { User } from '../../users/entities/user.entity';
import { Complaint } from './complaint.entity';

@Entity('complaint_messages')
@Index('idx_complaint_messages_thread', ['complaintId', 'createdAt'])
export class ComplaintMessage extends BaseEntity {
  @Column({ type: 'uuid' })
  complaintId: string;

  @ManyToOne(() => Complaint, (complaint) => complaint.messages, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'complaintId' })
  complaint: Complaint;

  /** Null for system-generated entries such as status changes. */
  @Column({ type: 'uuid', nullable: true })
  authorId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'authorId' })
  author: User | null;

  @Column({ type: 'enum', enum: ComplaintAuthorType })
  authorType: ComplaintAuthorType;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'text', array: true, default: () => "'{}'" })
  attachmentUrls: string[];

  /** Staff-only note; must be filtered out of customer-facing responses. */
  @Column({ type: 'boolean', default: false })
  isInternalNote: boolean;

  /** True when the reply was drafted by the AI support assistant. */
  @Column({ type: 'boolean', default: false })
  isAiGenerated: boolean;
}
