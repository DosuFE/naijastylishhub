import { registerAs } from '@nestjs/config';

/**
 * Paystack webhook HMAC verification uses PAYSTACK_SECRET_KEY (see
 * payments.service.ts). Flutterwave remains deferred for MVP.
 */
export default registerAs('payment', () => ({
  paystack: {
    secretKey: process.env.PAYSTACK_SECRET_KEY ?? '',
    publicKey: process.env.PAYSTACK_PUBLIC_KEY ?? '',
  },
  flutterwave: {
    secretKey: process.env.FLUTTERWAVE_SECRET_KEY ?? '',
    publicKey: process.env.FLUTTERWAVE_PUBLIC_KEY ?? '',
    webhookSecretHash: process.env.FLUTTERWAVE_WEBHOOK_SECRET_HASH ?? '',
  },
}));
