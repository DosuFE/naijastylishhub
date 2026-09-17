import { randomBytes } from 'crypto';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Crockford-style base32, avoiding characters customers misread over the phone. */
const randomCode = (length: number): string => {
  const bytes = randomBytes(length);

  let code = '';

  for (let index = 0; index < length; index += 1) {
    code += ALPHABET[bytes[index] % ALPHABET.length];
  }

  return code;
};

/** Human-quotable order number, e.g. `NSH-4K2P9QXA`. */
export const generateOrderNumber = (): string => `NSH-${randomCode(8)}`;

/** Payment reference sent to Paystack/Flutterwave; also the idempotency key. */
export const generatePaymentReference = (): string =>
  `NSHPAY-${Date.now().toString(36).toUpperCase()}-${randomCode(6)}`;

/** Ticket number surfaced to customers in the complaints UI. */
export const generateComplaintReference = (): string => `NSHC-${randomCode(8)}`;
