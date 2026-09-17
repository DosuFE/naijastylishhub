import { envValidationSchema } from './env.validation';

const baseEnv = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/nsh',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('envValidationSchema', () => {
  it('accepts a valid development configuration', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'development',
      CORS_ORIGINS: 'http://localhost:3000',
      FRONTEND_URL: 'http://localhost:3000',
    });

    expect(error).toBeUndefined();
  });

  it('requires non-empty CORS_ORIGINS in production', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      CORS_ORIGINS: '   ',
      FRONTEND_URL: 'https://app.example.com',
      PAYSTACK_SECRET_KEY: 'sk_live_example',
    });

    expect(error).toBeDefined();
  });

  it('requires FRONTEND_URL outside localhost in production', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.example.com',
      FRONTEND_URL: 'http://localhost:3000',
      PAYSTACK_SECRET_KEY: 'sk_live_example',
    });

    expect(error).toBeDefined();
  });

  it('requires PAYSTACK_SECRET_KEY in production', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.example.com',
      FRONTEND_URL: 'https://app.example.com',
    });

    expect(error?.message).toMatch(/PAYSTACK_SECRET_KEY/i);
  });

  it('rejects identical JWT secrets', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      JWT_ACCESS_SECRET: 'c'.repeat(32),
      JWT_REFRESH_SECRET: 'c'.repeat(32),
      NODE_ENV: 'development',
    });

    expect(error?.message).toMatch(/must be different/i);
  });

  it('rejects placeholder JWT secrets in production', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.example.com',
      FRONTEND_URL: 'https://app.example.com',
      PAYSTACK_SECRET_KEY: 'sk_live_example',
      EMAIL_FROM: 'NaijaStyleHub <no-reply@example.com>',
      RESEND_API_KEY: 're_test_example',
      JWT_ACCESS_SECRET: 'replace-with-at-least-32-characters-access-secret',
      JWT_REFRESH_SECRET: 'd'.repeat(32),
    });

    expect(error?.message).toMatch(/placeholder/i);
  });

  it('accepts valid production Resend configuration', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.example.com',
      FRONTEND_URL: 'https://app.example.com',
      PAYSTACK_SECRET_KEY: 'sk_live_example',
      EMAIL_PROVIDER: 'resend',
      RESEND_API_KEY: 're_test_example',
      EMAIL_FROM: 'NaijaStyleHub <no-reply@example.com>',
    });

    expect(error).toBeUndefined();
  });

  it('requires RESEND_API_KEY when Resend is the email provider', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.example.com',
      FRONTEND_URL: 'https://app.example.com',
      PAYSTACK_SECRET_KEY: 'sk_live_example',
      EMAIL_FROM: 'NaijaStyleHub <no-reply@example.com>',
    });

    expect(error?.message).toMatch(/RESEND_API_KEY/i);
  });

  it('requires EMAIL_FROM in production', () => {
    const { error } = envValidationSchema.validate({
      ...baseEnv,
      NODE_ENV: 'production',
      CORS_ORIGINS: 'https://app.example.com',
      FRONTEND_URL: 'https://app.example.com',
      PAYSTACK_SECRET_KEY: 'sk_live_example',
      RESEND_API_KEY: 're_test_example',
    });

    expect(error?.message).toMatch(/EMAIL_FROM/i);
  });
});
