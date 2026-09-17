import {
  safePaymentErrorMetadata,
  truncatePaymentReferenceForLog,
} from './payment-log.util';

describe('payment log helpers', () => {
  it('truncates long payment references for logs', () => {
    expect(truncatePaymentReferenceForLog('NSHPAY-MTWQ4X2V-9P6NABCDEFGH')).toBe(
      'NSHPAY-MTWQ4X2V-9P6N…',
    );
  });

  it('keeps short payment references unchanged', () => {
    expect(truncatePaymentReferenceForLog('NSHPAY-TEST1234')).toBe(
      'NSHPAY-TEST1234',
    );
  });

  it('extracts safe error metadata', () => {
    expect(safePaymentErrorMetadata(new Error('Paystack timeout'))).toEqual({
      name: 'Error',
      message: 'Paystack timeout',
    });
  });
});
