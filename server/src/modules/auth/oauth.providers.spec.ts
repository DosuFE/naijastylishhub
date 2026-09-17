import { buildOAuthProviders } from './oauth.providers';

describe('buildOAuthProviders', () => {
  const originalGoogleId = process.env.GOOGLE_CLIENT_ID;
  const originalGoogleSecret = process.env.GOOGLE_CLIENT_SECRET;
  const originalFacebookId = process.env.FACEBOOK_APP_ID;
  const originalFacebookSecret = process.env.FACEBOOK_APP_SECRET;

  afterEach(() => {
    process.env.GOOGLE_CLIENT_ID = originalGoogleId;
    process.env.GOOGLE_CLIENT_SECRET = originalGoogleSecret;
    process.env.FACEBOOK_APP_ID = originalFacebookId;
    process.env.FACEBOOK_APP_SECRET = originalFacebookSecret;
  });

  it('registers no OAuth strategies when credentials are absent', () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.FACEBOOK_APP_ID;
    delete process.env.FACEBOOK_APP_SECRET;

    expect(buildOAuthProviders()).toEqual([]);
  });

  it('registers Google only when Google credentials are configured', () => {
    process.env.GOOGLE_CLIENT_ID = 'google-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'google-client-secret';
    delete process.env.FACEBOOK_APP_ID;
    delete process.env.FACEBOOK_APP_SECRET;

    const providers = buildOAuthProviders();

    expect(providers).toHaveLength(1);
    expect(providers[0]?.name).toBe('GoogleStrategy');
  });

  it('registers Facebook only when Facebook credentials are configured', () => {
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    process.env.FACEBOOK_APP_ID = 'facebook-app-id';
    process.env.FACEBOOK_APP_SECRET = 'facebook-app-secret';

    const providers = buildOAuthProviders();

    expect(providers).toHaveLength(1);
    expect(providers[0]?.name).toBe('FacebookStrategy');
  });
});
