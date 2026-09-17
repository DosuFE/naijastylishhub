import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Profile, Strategy } from 'passport-google-oauth20';

import { AuthService } from '../auth.service';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      clientID: configService.getOrThrow<string>('oauth.google.clientId'),

      clientSecret: configService.getOrThrow<string>(
        'oauth.google.clientSecret',
      ),

      callbackURL: configService.getOrThrow<string>('oauth.google.callbackUrl'),

      scope: ['email', 'profile'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): Promise<User> {
    const email = profile.emails?.[0]?.value ?? null;

    const firstName =
      profile.name?.givenName ?? profile.displayName?.split(' ')[0] ?? 'User';

    const lastName =
      profile.name?.familyName ??
      profile.displayName?.split(' ').slice(1).join(' ') ??
      '';

    const avatar = profile.photos?.[0]?.value ?? null;

    return this.authService.validateOAuthUser({
      provider: 'google',
      providerId: profile.id,
      email,
      firstName,
      lastName,
      avatar,
    });
  }
}
