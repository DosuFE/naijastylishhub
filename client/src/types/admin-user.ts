import type { PaginatedData, PaginationQuery } from "./api";
import type { AuthProvider, Role } from "./auth";

export interface AdminUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: Role;
  provider: AuthProvider;
  avatarUrl: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  isActive: boolean;
  isBlocked: boolean;
  blockedReason: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AdminUserListResult = PaginatedData<AdminUserSummary>;

export type AdminUserListQuery = PaginationQuery;
