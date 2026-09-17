import type { Provider } from '@nestjs/common';

import {
  isFacebookOAuthConfigured,
  isGoogleOAuthConfigured,
} from '../../config/env-validation.helpers';
import { FacebookStrategy } from './strategies/facebooks.strategy';
import { GoogleStrategy } from './strategies/googles.strategy';

export function buildOAuthProviders(): Provider[] {
  const providers: Provider[] = [];

  if (
    isGoogleOAuthConfigured(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    )
  ) {
    providers.push(GoogleStrategy);
  }

  if (
    isFacebookOAuthConfigured(
      process.env.FACEBOOK_APP_ID,
      process.env.FACEBOOK_APP_SECRET,
    )
  ) {
    providers.push(FacebookStrategy);
  }

  return providers;
}

export function isGoogleOAuthEnabled(): boolean {
  return isGoogleOAuthConfigured(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );
}

export function isFacebookOAuthEnabled(): boolean {
  return isFacebookOAuthConfigured(
    process.env.FACEBOOK_APP_ID,
    process.env.FACEBOOK_APP_SECRET,
  );
}
