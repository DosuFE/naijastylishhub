import type { Role } from "@/types/auth";

export const ADMIN_STAFF_ROLES: readonly Role[] = ["admin", "super_admin"];

export function isStaffRole(role: Role | undefined | null): boolean {
  return role != null && ADMIN_STAFF_ROLES.includes(role);
}
