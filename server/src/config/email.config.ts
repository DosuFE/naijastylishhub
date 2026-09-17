import { registerAs } from '@nestjs/config';

import {
  normalizeFrontendUrl,
  resolveEmailProvider,
} from './env-validation.helpers';

export default registerAs('email', () => ({
  verificationTtlSeconds: Number(process.env.EMAIL_VERIFICATION_TTL) || 86_400,
  passwordResetTtlSeconds: Number(process.env.PASSWORD_RESET_TTL) || 3600,
  frontendUrl: normalizeFrontendUrl(
    process.env.FRONTEND_URL ?? 'http://localhost:3000',
  ),
  fromAddress: process.env.EMAIL_FROM ?? 'noreply@naijastylishhub.com',
  /** `preview` captures emails in memory; `resend` delivers via Resend. */
  emailProvider: resolveEmailProvider(
    process.env.NODE_ENV ?? 'development',
    process.env.EMAIL_PROVIDER,
  ),
  resendApiKey: process.env.RESEND_API_KEY ?? '',
}));
