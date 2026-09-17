import { Role } from '../../../common/enums/role.enum';

/**
 * Roles a super admin may assign through the role-management API.
 *
 * SUPER_ADMIN is intentionally excluded — the codebase does not define a policy
 * for creating or transferring super-admin privileges. That requires an explicit
 * operational process outside this endpoint (Phase 2.2.8.4 decision).
 */
export const ASSIGNABLE_ROLES = [
  Role.CUSTOMER,
  Role.DESIGNER,
  Role.ADMIN,
] as const;

export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export const isAssignableRole = (role: Role): role is AssignableRole =>
  (ASSIGNABLE_ROLES as readonly Role[]).includes(role);
