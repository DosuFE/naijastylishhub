import { createHmac, timingSafeEqual } from 'crypto';

export const verifyPaystackSignature = (
  rawBody: Buffer | string,
  signature: string | undefined,
  secretKey: string,
): boolean => {
  if (!signature || !secretKey) {
    return false;
  }

  const digest = createHmac('sha512', secretKey).update(rawBody).digest('hex');

  const expected = Buffer.from(digest, 'utf8');
  const received = Buffer.from(signature, 'utf8');

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
};
