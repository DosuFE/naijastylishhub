import { Role } from '../../../common/enums/role.enum';

export type TokenType = 'access' | 'refresh';

export interface JwtPayload {
  sub: string;
  email: string | null;
  role: Role;
  type: TokenType;
  /** Present on access and refresh tokens; maps to the Redis session key. */
  jti?: string;
  /** Issued-at, in seconds. Populated by `jsonwebtoken`. */
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload extends JwtPayload {
  type: 'refresh';
  jti: string;
}
