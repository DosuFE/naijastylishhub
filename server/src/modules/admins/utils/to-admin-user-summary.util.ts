import { User } from '../../users/entities/user.entity';
import { AdminUserSummary } from '../types/admin-user-summary.type';

export function toAdminUserSummary(user: User): AdminUserSummary {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    provider: user.provider,
    avatarUrl: user.avatarUrl,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    isActive: user.isActive,
    isBlocked: user.isBlocked,
    blockedReason: user.blockedReason,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
