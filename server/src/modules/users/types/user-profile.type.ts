import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';
import { UserGender } from '../../../common/enums/user.enum';

/** Safe customer-facing profile returned by GET/PATCH /users/me. */
export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  role: Role;
  provider: AuthProvider;
  avatarUrl: string | null;
  gender: UserGender;
  dateOfBirth: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  acceptsMarketingEmails: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
