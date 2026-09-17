import { Role } from '../../../common/enums/role.enum';
import { AddressType, UserGender } from '../../../common/enums/user.enum';
import { extractOwnedUserUploadPublicId } from '../../uploads/utils/upload-ownership.util';
import { Address } from '../../users/entities/address.entity';
import { User } from '../../users/entities/user.entity';

const FORBIDDEN_AUDIT_KEYS = new Set([
  'password',
  'passwordhash',
  'passwordHash',
  'refreshtoken',
  'refreshToken',
  'accesstoken',
  'accessToken',
  'token',
  'authorization',
  'secret',
  'providerid',
  'providerId',
  'tokensinvalidbefore',
  'tokensInvalidBefore',
  'passwordchangedat',
  'passwordChangedAt',
  'code',
  'otp',
  'otpcode',
  'otpCode',
  'rawcode',
  'rawCode',
  'verificationcode',
  'verificationCode',
  'sessionsecret',
  'sessionSecret',
]);

export interface UserModerationAuditState {
  role: Role;
  isActive: boolean;
  isBlocked: boolean;
  blockedReason: string | null;
}

export interface UserProfileAuditState {
  firstName: string;
  lastName: string;
  phone: string | null;
  gender: UserGender;
  dateOfBirth: string | null;
  acceptsMarketingEmails: boolean;
  isPhoneVerified: boolean;
  avatarPublicId: string | null;
}

export interface AddressAuditState {
  label: string | null;
  type: AddressType;
  recipientName: string;
  city: string;
  state: string;
  country: string;
  isDefault: boolean;
}

export function captureUserModerationState(
  user: Pick<User, 'role' | 'isActive' | 'isBlocked' | 'blockedReason'>,
): UserModerationAuditState {
  return {
    role: user.role,
    isActive: user.isActive,
    isBlocked: user.isBlocked,
    blockedReason: user.blockedReason,
  };
}

export function captureProfileAuditState(
  user: Pick<
    User,
    | 'id'
    | 'firstName'
    | 'lastName'
    | 'phone'
    | 'gender'
    | 'dateOfBirth'
    | 'acceptsMarketingEmails'
    | 'isPhoneVerified'
    | 'avatarUrl'
  >,
): UserProfileAuditState {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth,
    acceptsMarketingEmails: user.acceptsMarketingEmails,
    isPhoneVerified: user.isPhoneVerified,
    avatarPublicId: extractOwnedUserUploadPublicId(user.avatarUrl, user.id),
  };
}

export function captureAddressAuditState(
  address: Pick<
    Address,
    | 'label'
    | 'type'
    | 'recipientName'
    | 'city'
    | 'state'
    | 'country'
    | 'isDefault'
  >,
): AddressAuditState {
  return {
    label: address.label,
    type: address.type,
    recipientName: address.recipientName,
    city: address.city,
    state: address.state,
    country: address.country,
    isDefault: address.isDefault,
  };
}

export function sanitizeAuditState(
  state: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!state) {
    return null;
  }

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(state)) {
    if (FORBIDDEN_AUDIT_KEYS.has(key)) {
      continue;
    }

    if (isPlainAuditObject(value)) {
      sanitized[key] = sanitizeAuditState(value);
      continue;
    }

    sanitized[key] = value;
  }

  return sanitized;
}

function isPlainAuditObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
