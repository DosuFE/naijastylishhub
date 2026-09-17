import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';

import { BaseEntity } from '../../../common/database/base.entity';
import { AuditAction } from '../../../common/enums/audit.enum';
import { User } from '../../users/entities/user.entity';

/**
 * Append-only record of privileged actions. Rows are never updated or deleted
 * — that is the whole point of the table.
 */
@Entity('audit_logs')
@Index('idx_audit_actor', ['actorId', 'createdAt'])
@Index('idx_audit_action', ['action', 'createdAt'])
@Index('idx_audit_entity', ['entityType', 'entityId'])
export class AuditLog extends BaseEntity {
  /** Nullable so the trail survives the actor's account being removed. */
  @Column({ type: 'uuid', nullable: true })
  actorId: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'actorId' })
  actor: User | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  actorEmail: string | null;

  @Column({ type: 'enum', enum: AuditAction })
  action: AuditAction;

  @Column({ type: 'varchar', length: 60 })
  entityType: string;

  @Column({ type: 'uuid', nullable: true })
  entityId: string | null;

  @Column({ type: 'jsonb', nullable: true })
  before: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  after: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 60, nullable: true })
  ipAddress: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  userAgent: string | null;
}
