import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';
import { User } from '../../users/entities/user.entity';
import { toAdminUserSummary } from './to-admin-user-summary.util';

describe('toAdminUserSummary', () => {
  it('maps only safe administrative fields', () => {
    const user = {
      id: '11111111-1111-1111-1111-111111111111',
      firstName: 'Ada',
      lastName: 'Okafor',
      fullName: 'Ada Okafor',
      email: 'ada@example.com',
      phone: '+2348031234567',
      passwordHash: 'must-not-leak',
      role: Role.CUSTOMER,
      provider: AuthProvider.LOCAL,
      providerId: 'oauth-id',
      avatarUrl: null,
      isEmailVerified: true,
      isPhoneVerified: false,
      isActive: true,
      isBlocked: false,
      blockedReason: null,
      tokensInvalidBefore: new Date(),
      passwordChangedAt: new Date(),
      lastLoginAt: null,
      createdAt: new Date('2025-12-01T00:00:00.000Z'),
      updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    } as User;

    const summary = toAdminUserSummary(user);

    expect(summary).toMatchObject({
      id: user.id,
      email: user.email,
      role: Role.CUSTOMER,
    });
    expect(summary).not.toHaveProperty('passwordHash');
    expect(summary).not.toHaveProperty('tokensInvalidBefore');
    expect(summary).not.toHaveProperty('passwordChangedAt');
    expect(summary).not.toHaveProperty('providerId');
  });
});
