import { Role } from '../../../common/enums/role.enum';

export interface AuthUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  role: Role;
  avatarUrl: string | null;
  isEmailVerified: boolean;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Access-token lifetime in seconds, so the client can schedule a refresh. */
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface AuthResponse extends TokenPair {
  user: AuthUserSummary;
}
