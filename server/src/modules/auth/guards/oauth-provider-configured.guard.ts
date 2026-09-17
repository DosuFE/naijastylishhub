import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  isFacebookOAuthEnabled,
  isGoogleOAuthEnabled,
} from '../oauth.providers';

type OAuthProviderName = 'google' | 'facebook';

@Injectable()
export class OAuthProviderConfiguredGuard implements CanActivate {
  constructor(private readonly provider: OAuthProviderName) {}

  canActivate(_context: ExecutionContext): boolean {
    const enabled =
      this.provider === 'google'
        ? isGoogleOAuthEnabled()
        : isFacebookOAuthEnabled();

    if (!enabled) {
      throw new NotFoundException('OAuth provider is not configured.');
    }

    return true;
  }
}

export function createOAuthProviderConfiguredGuard(
  provider: OAuthProviderName,
): typeof OAuthProviderConfiguredGuard {
  @Injectable()
  class ProviderConfiguredGuard extends OAuthProviderConfiguredGuard {
    constructor() {
      super(provider);
    }
  }

  return ProviderConfiguredGuard;
}

export const GoogleOAuthConfiguredGuard =
  createOAuthProviderConfiguredGuard('google');

export const FacebookOAuthConfiguredGuard =
  createOAuthProviderConfiguredGuard('facebook');
