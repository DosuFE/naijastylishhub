import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AuditAction } from '../../common/enums/audit.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import {
  AUDIT_ENTITY_ADDRESS,
  AUDIT_ENTITY_USER,
} from './constants/audit-entity.constant';
import { AuditLog } from './entities/audit-log.entity';
import {
  AuditRequestMetadata,
  RecordAuditLogInput,
} from './types/audit-log.types';
import {
  sanitizeAuditState,
  AddressAuditState,
  UserModerationAuditState,
  UserProfileAuditState,
} from './utils/audit-snapshot.util';

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogs: Repository<AuditLog>,
  ) {}

  async record(input: RecordAuditLogInput): Promise<AuditLog> {
    const entry = this.auditLogs.create({
      actorId: input.actor.id,
      actorEmail: input.actor.email,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      before: sanitizeAuditState(input.before),
      after: sanitizeAuditState(input.after),
      description: input.description?.trim() || null,
      ipAddress: input.metadata?.ipAddress ?? null,
      userAgent: input.metadata?.userAgent ?? null,
    });

    return this.auditLogs.save(entry);
  }

  async recordUserBlocked(input: {
    actor: AuthenticatedUser;
    targetId: string;
    before: UserModerationAuditState;
    after: UserModerationAuditState;
    description?: string | null;
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.USER_BLOCKED,
      entityType: AUDIT_ENTITY_USER,
      entityId: input.targetId,
      actor: input.actor,
      before: { ...input.before },
      after: { ...input.after },
      description: input.description,
      metadata: input.metadata,
    });
  }

  async recordUserUnblocked(input: {
    actor: AuthenticatedUser;
    targetId: string;
    before: UserModerationAuditState;
    after: UserModerationAuditState;
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.USER_UNBLOCKED,
      entityType: AUDIT_ENTITY_USER,
      entityId: input.targetId,
      actor: input.actor,
      before: { ...input.before },
      after: { ...input.after },
      metadata: input.metadata,
    });
  }

  async recordRoleChanged(input: {
    actor: AuthenticatedUser;
    targetId: string;
    before: UserModerationAuditState;
    after: UserModerationAuditState;
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.ROLE_CHANGED,
      entityType: AUDIT_ENTITY_USER,
      entityId: input.targetId,
      actor: input.actor,
      before: { role: input.before.role },
      after: { role: input.after.role },
      metadata: input.metadata,
    });
  }

  async recordProfileUpdated(input: {
    actor: AuthenticatedUser;
    before: UserProfileAuditState;
    after: UserProfileAuditState;
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.PROFILE_UPDATED,
      entityType: AUDIT_ENTITY_USER,
      entityId: input.actor.id,
      actor: input.actor,
      before: { ...input.before },
      after: { ...input.after },
      metadata: input.metadata,
    });
  }

  async recordPasswordChanged(input: {
    actor: AuthenticatedUser;
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.PASSWORD_CHANGED,
      entityType: AUDIT_ENTITY_USER,
      entityId: input.actor.id,
      actor: input.actor,
      before: null,
      after: null,
      metadata: input.metadata,
    });
  }

  async recordAddressCreated(input: {
    actor: AuthenticatedUser;
    addressId: string;
    after: AddressAuditState;
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.ADDRESS_CREATED,
      entityType: AUDIT_ENTITY_ADDRESS,
      entityId: input.addressId,
      actor: input.actor,
      before: null,
      after: { ...input.after },
      metadata: input.metadata,
    });
  }

  async recordAddressUpdated(input: {
    actor: AuthenticatedUser;
    addressId: string;
    before: AddressAuditState;
    after: AddressAuditState;
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.ADDRESS_UPDATED,
      entityType: AUDIT_ENTITY_ADDRESS,
      entityId: input.addressId,
      actor: input.actor,
      before: { ...input.before },
      after: { ...input.after },
      metadata: input.metadata,
    });
  }

  async recordAddressDeleted(input: {
    actor: AuthenticatedUser;
    addressId: string;
    before: AddressAuditState;
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.ADDRESS_DELETED,
      entityType: AUDIT_ENTITY_ADDRESS,
      entityId: input.addressId,
      actor: input.actor,
      before: { ...input.before },
      after: null,
      metadata: input.metadata,
    });
  }

  async recordPhoneVerified(input: {
    actor: AuthenticatedUser;
    before: { isPhoneVerified: boolean };
    after: { isPhoneVerified: boolean };
    metadata?: AuditRequestMetadata;
  }): Promise<AuditLog> {
    return this.record({
      action: AuditAction.PHONE_VERIFIED,
      entityType: AUDIT_ENTITY_USER,
      entityId: input.actor.id,
      actor: input.actor,
      before: { ...input.before },
      after: { ...input.after },
      metadata: input.metadata,
    });
  }

  /**
   * Persists an audit row after the privileged mutation succeeds. Failures are
   * logged and rethrown so a lost audit entry is never silent.
   */
  async recordAfterMutation(write: () => Promise<AuditLog>): Promise<AuditLog> {
    try {
      return await write();
    } catch (error) {
      this.logger.error(
        'Failed to persist audit log after successful mutation',
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }
}

// Re-export for callers that still import moderation helpers from the service module.
export { captureUserModerationState } from './utils/audit-snapshot.util';
