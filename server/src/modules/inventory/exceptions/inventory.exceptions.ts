import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

export enum InventoryErrorCode {
  INSUFFICIENT_STOCK = 'INSUFFICIENT_STOCK',
  VARIANT_NOT_FOUND = 'VARIANT_NOT_FOUND',
  VARIANT_INACTIVE = 'VARIANT_INACTIVE',
  INVALID_QUANTITY = 'INVALID_QUANTITY',
  INVALID_RESERVATION = 'INVALID_RESERVATION',
}

export class InsufficientStockException extends ConflictException {
  constructor(variantId: string) {
    super({
      statusCode: 409,
      message: 'Insufficient stock for this variant',
      code: InventoryErrorCode.INSUFFICIENT_STOCK,
      variantId,
      error: InventoryErrorCode.INSUFFICIENT_STOCK,
    });
  }
}

export class VariantNotFoundException extends NotFoundException {
  constructor(variantId: string) {
    super({
      statusCode: 404,
      message: 'Product variant not found',
      code: InventoryErrorCode.VARIANT_NOT_FOUND,
      variantId,
      error: InventoryErrorCode.VARIANT_NOT_FOUND,
    });
  }
}

export class VariantInactiveException extends BadRequestException {
  constructor(variantId: string) {
    super({
      statusCode: 400,
      message: 'Product variant is not active',
      code: InventoryErrorCode.VARIANT_INACTIVE,
      variantId,
      error: InventoryErrorCode.VARIANT_INACTIVE,
    });
  }
}

export class InvalidQuantityException extends BadRequestException {
  constructor(variantId?: string) {
    super({
      statusCode: 400,
      message: 'Quantity must be a positive integer',
      code: InventoryErrorCode.INVALID_QUANTITY,
      variantId,
      error: InventoryErrorCode.INVALID_QUANTITY,
    });
  }
}

export class InvalidReservationException extends BadRequestException {
  constructor(message: string, reservationId?: string) {
    super({
      statusCode: 400,
      message,
      code: InventoryErrorCode.INVALID_RESERVATION,
      reservationId,
      error: InventoryErrorCode.INVALID_RESERVATION,
    });
  }
}
