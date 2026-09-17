import { createHash, randomBytes, randomInt } from 'crypto';

export function generateVerificationToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashVerificationToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

/** Cryptographically secure numeric OTP (zero-padded). */
export function generateOtpCode(length: number): string {
  const max = 10 ** length;

  return randomInt(0, max).toString().padStart(length, '0');
}
