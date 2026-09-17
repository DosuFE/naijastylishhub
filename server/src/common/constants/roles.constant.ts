import { Role } from '../enums/role.enum';

/**
 * Staff roles — platform operators with access to `/admins/*` endpoints.
 * Separate from seller/storefront ownership; having ADMIN does not bypass
 * seller product ownership checks on `/seller/products/*`.
 *
 * See `src/common/authorization/AUTHORIZATION-POLICY.md`.
 */
export const STAFF_ROLES: readonly Role[] = [Role.ADMIN, Role.SUPER_ADMIN];

/**
 * Roles historically associated with storefront sellers. Seller API routes do
 * **not** use this list — they enforce storefront/product ownership instead.
 * A CUSTOMER with a storefront has the same seller permissions as a DESIGNER.
 */
export const SELLER_ROLES: readonly Role[] = [
  Role.DESIGNER,
  Role.ADMIN,
  Role.SUPER_ADMIN,
];

export const isStaffRole = (role: Role): boolean => STAFF_ROLES.includes(role);
