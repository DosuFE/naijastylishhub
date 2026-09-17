import { BadRequestException, ConflictException } from '@nestjs/common';

export enum CheckoutErrorCode {
  EMPTY_CART = 'EMPTY_CART',
  PRICE_CHANGED = 'PRICE_CHANGED',
  CHECKOUT_IN_PROGRESS = 'CHECKOUT_IN_PROGRESS',
}

export class EmptyCartCheckoutException extends BadRequestException {
  constructor() {
    super({
      statusCode: 400,
      message: 'Your cart is empty. Add items before checking out.',
      code: CheckoutErrorCode.EMPTY_CART,
      error: CheckoutErrorCode.EMPTY_CART,
    });
  }
}

export class CheckoutPriceChangedException extends BadRequestException {
  constructor() {
    super({
      statusCode: 400,
      message:
        'Some item prices changed since they were added. Review your cart and try again.',
      code: CheckoutErrorCode.PRICE_CHANGED,
      error: CheckoutErrorCode.PRICE_CHANGED,
    });
  }
}

export class CheckoutInProgressException extends ConflictException {
  constructor() {
    super({
      statusCode: 409,
      message:
        'A checkout with this request is already in progress. Please wait a moment.',
      code: CheckoutErrorCode.CHECKOUT_IN_PROGRESS,
      error: CheckoutErrorCode.CHECKOUT_IN_PROGRESS,
    });
  }
}
