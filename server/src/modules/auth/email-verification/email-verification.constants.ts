export const EMAIL_VERIFICATION_TOKEN_PREFIX = 'auth:email-verify:token';
export const EMAIL_VERIFICATION_USER_PREFIX = 'auth:email-verify:user';

export const emailVerificationTokenKey = (tokenHash: string): string =>
  `${EMAIL_VERIFICATION_TOKEN_PREFIX}:${tokenHash}`;

export const emailVerificationUserKey = (userId: string): string =>
  `${EMAIL_VERIFICATION_USER_PREFIX}:${userId}`;

export const VERIFICATION_RESEND_MESSAGE =
  'If an account exists with this email, a verification link has been sent.';

export const VERIFICATION_INVALID_MESSAGE =
  'Invalid or expired verification link.';
