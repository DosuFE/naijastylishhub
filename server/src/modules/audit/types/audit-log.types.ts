import { AuditAction } from '../../../common/enums/audit.enum';
import type { AuthenticatedUser } from '../../../common/interfaces/authenticated-user.interface';

export interface AuditRequestMetadata {
  ipAddress?: string | null;
  userAgent?: string | null;
}

export interface RecordAuditLogInput {
  action: AuditAction;
  entityType: string;
  entityId: string;
  actor: AuthenticatedUser;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  description?: string | null;
  metadata?: AuditRequestMetadata;
}
