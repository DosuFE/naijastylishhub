import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

export enum PaymentErrorCode {
  PAYMENT_NOT_FOUND = 'PAYMENT_NOT_FOUND',
  ORDER_NOT_PAYABLE = 'ORDER_NOT_PAYABLE',
  PAYMENT_ALREADY_SETTLED = 'PAYMENT_ALREADY_SETTLED',
  PAYMENT_INITIALIZATION_FAILED = 'PAYMENT_INITIALIZATION_FAILED',
  PAYMENT_VERIFICATION_FAILED = 'PAYMENT_VERIFICATION_FAILED',
  PAYMENT_SETTLEMENT_INVENTORY_UNAVAILABLE = 'PAYMENT_SETTLEMENT_INVENTORY_UNAVAILABLE',
  PAYMENT_AMOUNT_MISMATCH = 'PAYMENT_AMOUNT_MISMATCH',
  PAYMENT_CURRENCY_MISMATCH = 'PAYMENT_CURRENCY_MISMATCH',
  PAYMENT_REFERENCE_MISMATCH = 'PAYMENT_REFERENCE_MISMATCH',
  INVALID_WEBHOOK_SIGNATURE = 'INVALID_WEBHOOK_SIGNATURE',
  PAYSTACK_NOT_CONFIGURED = 'PAYSTACK_NOT_CONFIGURED',
}

export class PaymentNotFoundException extends NotFoundException {
  constructor() {
    super({
      statusCode: 404,
      message: 'Payment not found',
      code: PaymentErrorCode.PAYMENT_NOT_FOUND,
      error: PaymentErrorCode.PAYMENT_NOT_FOUND,
    });
  }
}

export class OrderNotPayableException extends BadRequestException {
  constructor(message = 'This order cannot be paid right now.') {
    super({
      statusCode: 400,
      message,
      code: PaymentErrorCode.ORDER_NOT_PAYABLE,
      error: PaymentErrorCode.ORDER_NOT_PAYABLE,
    });
  }
}

export class PaymentAlreadySettledException extends ConflictException {
  constructor() {
    super({
      statusCode: 409,
      message: 'This payment has already been completed.',
      code: PaymentErrorCode.PAYMENT_ALREADY_SETTLED,
      error: PaymentErrorCode.PAYMENT_ALREADY_SETTLED,
    });
  }
}

export class PaymentInitializationFailedException extends BadRequestException {
  constructor(message = 'We could not start your payment. Please try again.') {
    super({
      statusCode: 400,
      message,
      code: PaymentErrorCode.PAYMENT_INITIALIZATION_FAILED,
      error: PaymentErrorCode.PAYMENT_INITIALIZATION_FAILED,
    });
  }
}

export class PaymentVerificationFailedException extends BadRequestException {
  constructor(message = 'We could not verify your payment.') {
    super({
      statusCode: 400,
      message,
      code: PaymentErrorCode.PAYMENT_VERIFICATION_FAILED,
      error: PaymentErrorCode.PAYMENT_VERIFICATION_FAILED,
    });
  }
}

export class PaymentSettlementInventoryException extends ConflictException {
  constructor(
    message = 'These items are no longer available. Your order has not been completed.',
  ) {
    super({
      statusCode: 409,
      message,
      code: PaymentErrorCode.PAYMENT_SETTLEMENT_INVENTORY_UNAVAILABLE,
      error: PaymentErrorCode.PAYMENT_SETTLEMENT_INVENTORY_UNAVAILABLE,
    });
  }
}

export class InvalidWebhookSignatureException extends UnauthorizedException {
  constructor() {
    super({
      statusCode: 401,
      message: 'Invalid webhook signature',
      code: PaymentErrorCode.INVALID_WEBHOOK_SIGNATURE,
      error: PaymentErrorCode.INVALID_WEBHOOK_SIGNATURE,
    });
  }
}

export class PaystackNotConfiguredException extends BadRequestException {
  constructor() {
    super({
      statusCode: 400,
      message: 'Paystack is not configured on this server.',
      code: PaymentErrorCode.PAYSTACK_NOT_CONFIGURED,
      error: PaymentErrorCode.PAYSTACK_NOT_CONFIGURED,
    });
  }
}

export class PaymentOwnershipException extends ForbiddenException {
  constructor() {
    super({
      statusCode: 403,
      message: 'You do not have access to this payment',
    });
  }
}
