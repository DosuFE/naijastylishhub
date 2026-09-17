import { createHmac } from 'crypto';

import { verifyPaystackSignature } from './paystack-signature.util';

describe('verifyPaystackSignature', () => {
  it('accepts a valid Paystack signature', () => {
    const rawBody = Buffer.from(JSON.stringify({ event: 'charge.success' }));
    const secretKey = 'sk_test_secret';
    const signature = createHmac('sha512', secretKey)
      .update(rawBody)
      .digest('hex');

    expect(verifyPaystackSignature(rawBody, signature, secretKey)).toBe(true);
  });

  it('rejects invalid signatures', () => {
    const rawBody = Buffer.from('{"event":"charge.success"}');

    expect(
      verifyPaystackSignature(rawBody, 'invalid-signature', 'sk_test_secret'),
    ).toBe(false);
  });
});
