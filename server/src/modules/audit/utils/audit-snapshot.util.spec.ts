import { Role } from '../../../common/enums/role.enum';
import {
  captureProfileAuditState,
  captureUserModerationState,
  sanitizeAuditState,
} from './audit-snapshot.util';

describe('audit-snapshot.util', () => {
  describe('captureUserModerationState', () => {
    it('captures moderation fields only', () => {
      expect(
        captureUserModerationState({
          role: Role.CUSTOMER,
          isActive: true,
          isBlocked: false,
          blockedReason: null,
        }),
      ).toEqual({
        role: Role.CUSTOMER,
        isActive: true,
        isBlocked: false,
        blockedReason: null,
      });
    });
  });

  describe('captureProfileAuditState', () => {
    it('captures safe profile fields for audit diffs', () => {
      expect(
        captureProfileAuditState({
          id: '11111111-1111-1111-1111-111111111111',
          firstName: 'Ada',
          lastName: 'Okafor',
          phone: '+2348031234567',
          gender: 'undisclosed' as never,
          dateOfBirth: '1995-01-01',
          acceptsMarketingEmails: true,
          isPhoneVerified: true,
          avatarUrl:
            'http://localhost:5000/uploads/users/11111111-1111-1111-1111-111111111111/avatar.webp',
        }),
      ).toEqual({
        firstName: 'Ada',
        lastName: 'Okafor',
        phone: '+2348031234567',
        gender: 'undisclosed',
        dateOfBirth: '1995-01-01',
        acceptsMarketingEmails: true,
        isPhoneVerified: true,
        avatarPublicId:
          'users/11111111-1111-1111-1111-111111111111/avatar.webp',
      });
    });
  });

  describe('sanitizeAuditState', () => {
    it('removes password and token keys', () => {
      expect(
        sanitizeAuditState({
          role: Role.ADMIN,
          passwordHash: 'hash',
          refreshToken: 'token',
          authorization: 'Bearer x',
        }),
      ).toEqual({ role: Role.ADMIN });
    });

    it('returns null for empty input', () => {
      expect(sanitizeAuditState(null)).toBeNull();
      expect(sanitizeAuditState(undefined)).toBeNull();
    });
  });
});
