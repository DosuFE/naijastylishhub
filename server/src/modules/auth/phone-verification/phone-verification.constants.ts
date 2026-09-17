export const PHONE_VERIFICATION_CODE_PREFIX = 'auth:phone-verify:code';
export const PHONE_VERIFICATION_USER_PREFIX = 'auth:phone-verify:user';
export const PHONE_VERIFICATION_ATTEMPTS_PREFIX = 'auth:phone-verify:attempts';
export const PHONE_VERIFICATION_LOCKOUT_PREFIX = 'auth:phone-verify:lockout';
export const PHONE_VERIFICATION_COOLDOWN_PREFIX = 'auth:phone-verify:cooldown';

export const phoneVerificationCodeKey = (codeHash: string): string =>
  `${PHONE_VERIFICATION_CODE_PREFIX}:${codeHash}`;

export const phoneVerificationUserKey = (userId: string): string =>
  `${PHONE_VERIFICATION_USER_PREFIX}:${userId}`;

export const phoneVerificationAttemptsKey = (userId: string): string =>
  `${PHONE_VERIFICATION_ATTEMPTS_PREFIX}:${userId}`;

export const phoneVerificationLockoutKey = (userId: string): string =>
  `${PHONE_VERIFICATION_LOCKOUT_PREFIX}:${userId}`;

export const phoneVerificationCooldownKey = (userId: string): string =>
  `${PHONE_VERIFICATION_COOLDOWN_PREFIX}:${userId}`;

export const PHONE_OTP_SEND_MESSAGE =
  'If your phone number is eligible, a verification code has been sent.';

export const PHONE_OTP_CONFIRM_SUCCESS_MESSAGE =
  'Phone number verified successfully.';

export const PHONE_OTP_INVALID_MESSAGE =
  'Invalid or expired verification code.';

export const PHONE_OTP_LOCKOUT_MESSAGE =
  'Too many failed attempts. Try again later.';

export const PHONE_OTP_COOLDOWN_MESSAGE =
  'Please wait before requesting another code.';

export const PHONE_OTP_ALREADY_VERIFIED_MESSAGE =
  'Phone number is already verified.';

export const PHONE_OTP_NO_PHONE_MESSAGE =
  'Add a phone number to your profile before verifying.';

export const PHONE_OTP_ACCOUNT_UNAVAILABLE_MESSAGE =
  'Unable to verify phone number at this time.';
