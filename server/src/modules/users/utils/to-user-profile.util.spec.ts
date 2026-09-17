import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';
import { UserGender } from '../../../common/enums/user.enum';
import { User } from '../entities/user.entity';
import { SENSITIVE_USER_FIELDS, toUserProfile } from './to-user-profile.util';

describe('toUserProfile', () => {
  const user = {
    id: '11111111-1111-1111-1111-111111111111',
    firstName: 'Ada',
    lastName: 'Okafor',
    email: 'ada@example.com',
    phone: '+2348031234567',
    role: Role.CUSTOMER,
    provider: AuthProvider.LOCAL,
    providerId: 'oauth-id',
    avatarUrl: null,
    gender: UserGender.UNDISCLOSED,
    dateOfBirth: '1995-06-15',
    isEmailVerified: true,
    isPhoneVerified: false,
    acceptsMarketingEmails: true,
    isActive: true,
    isBlocked: false,
    blockedReason: null,
    passwordHash: 'secret-hash',
    tokensInvalidBefore: new Date(),
    passwordChangedAt: new Date(),
    lastLoginAt: null,
    createdAt: new Date('2025-01-01T00:00:00.000Z'),
    updatedAt: new Date('2025-06-01T00:00:00.000Z'),
  } as User;

  it('returns the safe profile shape', () => {
    expect(toUserProfile(user)).toEqual({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: 'Ada Okafor',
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
    });
  });

  it('never exposes sensitive user fields', () => {
    const profile = toUserProfile(user);
    const serialized = JSON.stringify(profile);

    for (const field of SENSITIVE_USER_FIELDS) {
      expect(profile).not.toHaveProperty(field);
      expect(serialized).not.toContain('secret-hash');
      expect(serialized).not.toContain('oauth-id');
    }
  });
});
