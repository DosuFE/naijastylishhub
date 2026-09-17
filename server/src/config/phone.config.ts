import { registerAs } from '@nestjs/config';

export default registerAs('phone', () => ({
  otpTtlSeconds: Number(process.env.PHONE_OTP_TTL_SECONDS) || 600,
  otpMaxAttempts: Number(process.env.PHONE_OTP_MAX_ATTEMPTS) || 5,
  otpLockoutSeconds: Number(process.env.PHONE_OTP_LOCKOUT_SECONDS) || 900,
  otpResendCooldownSeconds:
    Number(process.env.PHONE_OTP_RESEND_COOLDOWN_SECONDS) || 60,
  otpLength: Number(process.env.PHONE_OTP_LENGTH) || 6,
  /** `console` for dev/test capture; `disabled` refuses delivery (production default). */
  smsProvider:
    process.env.SMS_PROVIDER ??
    (process.env.NODE_ENV === 'production' ? 'disabled' : 'console'),
}));
