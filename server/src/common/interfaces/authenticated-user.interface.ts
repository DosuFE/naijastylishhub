import { Role } from '../enums/role.enum';

/** Shape attached to `request.user` once the JWT strategy has validated a token. */
export interface AuthenticatedUser {
  id: string;
  email: string | null;
  role: Role;
  /** Present when the access token carries a session `jti` claim. */
  sessionId?: string;
}

declare module 'express' {
  interface Request {
    user?: AuthenticatedUser;
  }
}
