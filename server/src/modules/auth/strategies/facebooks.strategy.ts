import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-facebook';
import { ConfigService } from '@nestjs/config';

import { AuthService } from '../auth.service';

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      clientID: configService.getOrThrow<string>('oauth.facebook.clientId'),

      clientSecret: configService.getOrThrow<string>(
        'oauth.facebook.clientSecret',
      ),

      callbackURL: configService.getOrThrow<string>(
        'oauth.facebook.callbackUrl',
      ),

      profileFields: [
        'id',
        'emails',
        'name',
        'displayName',
        'picture.type(large)',
      ],
    });
  }

  async validate(accessToken: string, refreshToken: string, profile: Profile) {
    return this.authService.validateOAuthUser({
      provider: 'facebook',
      providerId: profile.id,
      email: profile.emails?.[0]?.value,
      firstName: profile.name?.givenName ?? '',
      lastName: profile.name?.familyName ?? '',
      avatar: profile.photos?.[0]?.value,
    });
  }
}
