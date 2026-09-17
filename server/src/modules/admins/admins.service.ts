import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import { isStaffRole } from '../../common/constants/roles.constant';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import type { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { AuditLogService } from '../audit/audit-log.service';
import type { AuditRequestMetadata } from '../audit/types/audit-log.types';
import { captureUserModerationState } from '../audit/utils/audit-snapshot.util';
import { SessionsService } from '../sessions/sessions.service';
import { UsersService } from '../users/users.service';
import type { AssignableRole } from './constants/assignable-roles.constant';
import { AdminUserListQueryDto } from './dto/admin-user-list-query.dto';
import { AdminUserSummary } from './types/admin-user-summary.type';
import { toAdminUserSummary } from './utils/to-admin-user-summary.util';

@Injectable()
export class AdminsService {
  constructor(
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async listUsers(
    query: AdminUserListQueryDto,
  ): Promise<PaginatedResult<AdminUserSummary>> {
    const result = await this.usersService.listPaginated(query);

    return {
      items: result.items.map(toAdminUserSummary),
      meta: result.meta,
    };
  }

  async getUser(id: string): Promise<AdminUserSummary> {
    const user = await this.usersService.findByIdOrFail(id);

    return toAdminUserSummary(user);
  }

  async blockUser(
    actor: AuthenticatedUser,
    targetId: string,
    reason?: string,
    metadata?: AuditRequestMetadata,
  ): Promise<AdminUserSummary> {
    if (actor.id === targetId) {
      throw new ForbiddenException('You cannot block your own account');
    }

    const target = await this.usersService.findByIdOrFail(targetId);
    this.assertModeratableTarget(target);
    const before = captureUserModerationState(target);

    const blocked = await this.usersService.blockUser(targetId, reason);
    const revokedAt = new Date();

    await this.sessionsService.revokeAllSessions(targetId);
    await this.usersService.invalidateTokensBefore(targetId, revokedAt);

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordUserBlocked({
        actor,
        targetId,
        before,
        after: captureUserModerationState(blocked),
        description: reason,
        metadata,
      }),
    );

    return toAdminUserSummary(blocked);
  }

  async activateUser(
    actor: AuthenticatedUser,
    targetId: string,
    metadata?: AuditRequestMetadata,
  ): Promise<AdminUserSummary> {
    const target = await this.usersService.findByIdOrFail(targetId);
    this.assertModeratableTarget(target);
    const before = captureUserModerationState(target);

    const activated = await this.usersService.activateUser(targetId);

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordUserUnblocked({
        actor,
        targetId,
        before,
        after: captureUserModerationState(activated),
        metadata,
      }),
    );

    return toAdminUserSummary(activated);
  }

  async updateUserRole(
    actor: AuthenticatedUser,
    targetId: string,
    role: AssignableRole,
    metadata?: AuditRequestMetadata,
  ): Promise<AdminUserSummary> {
    if (actor.id === targetId) {
      throw new ForbiddenException('You cannot change your own role');
    }

    const target = await this.usersService.findByIdOrFail(targetId);

    if (target.role === Role.SUPER_ADMIN) {
      throw new ForbiddenException(
        'Super admin accounts cannot be modified through this endpoint',
      );
    }

    if (target.role === role) {
      throw new BadRequestException('User already has this role');
    }

    const before = captureUserModerationState(target);
    const updated = await this.usersService.updateRole(targetId, role);
    const revokedAt = new Date();

    await this.sessionsService.revokeAllSessions(targetId);
    await this.usersService.invalidateTokensBefore(targetId, revokedAt);

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordRoleChanged({
        actor,
        targetId,
        before,
        after: captureUserModerationState(updated),
        metadata,
      }),
    );

    return toAdminUserSummary(updated);
  }

  /**
   * Staff accounts (ADMIN / SUPER_ADMIN) are not moderatable through the
   * standard block/activate endpoints. See AUTHORIZATION-POLICY.md.
   */
  private assertModeratableTarget(user: { role: Role }): void {
    if (isStaffRole(user.role)) {
      throw new ForbiddenException(
        'Staff accounts cannot be moderated through this endpoint',
      );
    }
  }
}
