import { User } from '../entities/user.entity';
import { UserProfile } from '../types/user-profile.type';

/** Maps a User entity to the safe profile shape exposed by /users/me. */
export function toUserProfile(user: User): UserProfile {
  const fullName =
    user.fullName ?? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim();

  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    provider: user.provider,
    avatarUrl: user.avatarUrl,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    acceptsMarketingEmails: user.acceptsMarketingEmails,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

/** Fields that must never appear in a UserProfile response. */
export const SENSITIVE_USER_FIELDS = [
  'passwordHash',
  'providerId',
  'tokensInvalidBefore',
  'passwordChangedAt',
  'isBlocked',
  'isActive',
  'blockedReason',
] as const;
