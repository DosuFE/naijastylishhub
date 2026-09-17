import { OAuthProvider } from './oauth-provider.type';

export interface OAuthUserData {
  provider: OAuthProvider;
  providerId: string;
  email?: string | null;
  firstName: string;
  lastName: string;
  avatar?: string | null;
}
