export const PASSWORD_RESET_TOKEN_PREFIX = 'auth:password-reset:token';
export const PASSWORD_RESET_USER_PREFIX = 'auth:password-reset:user';

export const passwordResetTokenKey = (tokenHash: string): string =>
  `${PASSWORD_RESET_TOKEN_PREFIX}:${tokenHash}`;

export const passwordResetUserKey = (userId: string): string =>
  `${PASSWORD_RESET_USER_PREFIX}:${userId}`;

export const FORGOT_PASSWORD_MESSAGE =
  'If an account exists with this email, a password reset link has been sent.';

export const PASSWORD_RESET_INVALID_MESSAGE =
  'Invalid or expired password reset link.';
