import { registerAs } from '@nestjs/config';

export default registerAs('auth', () => ({
  loginMaxAttempts: Number(process.env.AUTH_LOGIN_MAX_ATTEMPTS) || 5,
  loginLockoutSeconds: Number(process.env.AUTH_LOGIN_LOCKOUT_SECONDS) || 900,
  loginAttemptWindowSeconds:
    Number(process.env.AUTH_LOGIN_ATTEMPT_WINDOW_SECONDS) || 900,
}));
