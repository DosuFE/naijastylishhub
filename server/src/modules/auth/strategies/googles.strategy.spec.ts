import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import type { Profile } from 'passport-google-oauth20';

import { AuthProvider } from '../../../common/enums/auth-provider.enum';
import { Role } from '../../../common/enums/role.enum';
import { User } from '../../users/entities/user.entity';
import { AuthService } from '../auth.service';
import { GoogleStrategy } from './googles.strategy';

describe('GoogleStrategy (Phase 2.2.7.9)', () => {
  let strategy: GoogleStrategy;
  let validateOAuthUser: jest.Mock;

  const resolvedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'user@gmail.com',
    role: Role.CUSTOMER,
    provider: AuthProvider.GOOGLE,
  } as User;

  beforeEach(async () => {
    validateOAuthUser = jest.fn().mockResolvedValue(resolvedUser);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoogleStrategy,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn((key: string) => {
              const values: Record<string, string> = {
                'oauth.google.clientId': 'google-client-id',
                'oauth.google.clientSecret': 'google-client-secret',
                'oauth.google.callbackUrl':
                  'http://localhost:5000/api/v1/auth/google/callback',
              };

              return values[key];
            }),
          },
        },
        {
          provide: AuthService,
          useValue: {
            validateOAuthUser,
          },
        },
      ],
    }).compile();

    strategy = module.get(GoogleStrategy);
  });

  it('delegates Google profile resolution to AuthService.validateOAuthUser', async () => {
    const profile = {
      id: 'google-user-id',
      emails: [{ value: 'user@gmail.com' }],
      name: { givenName: 'Ada', familyName: 'Lovelace' },
      photos: [{ value: 'https://example.com/avatar.png' }],
      displayName: 'Ada Lovelace',
    } as Profile;

    const user = await strategy.validate(
      'oauth-access',
      'oauth-refresh',
      profile,
    );

    expect(validateOAuthUser).toHaveBeenCalledWith({
      provider: 'google',
      providerId: 'google-user-id',
      email: 'user@gmail.com',
      firstName: 'Ada',
      lastName: 'Lovelace',
      avatar: 'https://example.com/avatar.png',
    });
    expect(user).toBe(resolvedUser);
  });
});
