import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

export enum CartErrorCode {
  PRODUCT_NOT_FOUND = 'PRODUCT_NOT_FOUND',
  PRODUCT_INACTIVE = 'PRODUCT_INACTIVE',
  VARIANT_NOT_FOUND = 'VARIANT_NOT_FOUND',
  VARIANT_INACTIVE = 'VARIANT_INACTIVE',
  VARIANT_PRODUCT_MISMATCH = 'VARIANT_PRODUCT_MISMATCH',
  VARIANT_REQUIRED = 'VARIANT_REQUIRED',
  INVALID_CUSTOMIZATION = 'INVALID_CUSTOMIZATION',
  CART_ITEM_NOT_FOUND = 'CART_ITEM_NOT_FOUND',
  UNAUTHORIZED_CART_ACCESS = 'UNAUTHORIZED_CART_ACCESS',
  INVALID_CART_SESSION = 'INVALID_CART_SESSION',
  EXCESSIVE_QUANTITY = 'EXCESSIVE_QUANTITY',
}

export class CartProductNotFoundException extends NotFoundException {
  constructor(productId: string) {
    super({
      statusCode: 404,
      message: 'Product not found',
      code: CartErrorCode.PRODUCT_NOT_FOUND,
      productId,
      error: CartErrorCode.PRODUCT_NOT_FOUND,
    });
  }
}

export class CartProductInactiveException extends BadRequestException {
  constructor(productId: string) {
    super({
      statusCode: 400,
      message: 'Product is not available',
      code: CartErrorCode.PRODUCT_INACTIVE,
      productId,
      error: CartErrorCode.PRODUCT_INACTIVE,
    });
  }
}

export class CartVariantProductMismatchException extends BadRequestException {
  constructor(variantId: string, productId: string) {
    super({
      statusCode: 400,
      message: 'Variant does not belong to the selected product',
      code: CartErrorCode.VARIANT_PRODUCT_MISMATCH,
      variantId,
      productId,
      error: CartErrorCode.VARIANT_PRODUCT_MISMATCH,
    });
  }
}

export class CartVariantRequiredException extends BadRequestException {
  constructor(productId: string) {
    super({
      statusCode: 400,
      message: 'A variant selection is required for this product',
      code: CartErrorCode.VARIANT_REQUIRED,
      productId,
      error: CartErrorCode.VARIANT_REQUIRED,
    });
  }
}

export class InvalidCartCustomizationException extends BadRequestException {
  constructor(message = 'Invalid customization for this product') {
    super({
      statusCode: 400,
      message,
      code: CartErrorCode.INVALID_CUSTOMIZATION,
      error: CartErrorCode.INVALID_CUSTOMIZATION,
    });
  }
}

export class CartItemNotFoundException extends NotFoundException {
  constructor(itemId: string) {
    super({
      statusCode: 404,
      message: 'Cart item not found',
      code: CartErrorCode.CART_ITEM_NOT_FOUND,
      itemId,
      error: CartErrorCode.CART_ITEM_NOT_FOUND,
    });
  }
}

export class UnauthorizedCartAccessException extends ForbiddenException {
  constructor() {
    super({
      statusCode: 403,
      message: 'You do not have access to this cart',
      code: CartErrorCode.UNAUTHORIZED_CART_ACCESS,
      error: CartErrorCode.UNAUTHORIZED_CART_ACCESS,
    });
  }
}

export class InvalidCartSessionException extends BadRequestException {
  constructor() {
    super({
      statusCode: 400,
      message: 'Cart session is invalid or expired',
      code: CartErrorCode.INVALID_CART_SESSION,
      error: CartErrorCode.INVALID_CART_SESSION,
    });
  }
}

export class ExcessiveCartQuantityException extends BadRequestException {
  constructor(maxQuantity: number) {
    super({
      statusCode: 400,
      message: `Quantity cannot exceed ${maxQuantity}`,
      code: CartErrorCode.EXCESSIVE_QUANTITY,
      maxQuantity,
      error: CartErrorCode.EXCESSIVE_QUANTITY,
    });
  }
}
