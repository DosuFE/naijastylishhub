import { BadRequestException, NotFoundException } from '@nestjs/common';

export enum OrderErrorCode {
  ORDER_NOT_FOUND = 'ORDER_NOT_FOUND',
  INVALID_ORDER_STATUS_TRANSITION = 'INVALID_ORDER_STATUS_TRANSITION',
}

export class OrderNotFoundException extends NotFoundException {
  constructor() {
    super({
      statusCode: 404,
      message: 'Order not found',
      code: OrderErrorCode.ORDER_NOT_FOUND,
      error: OrderErrorCode.ORDER_NOT_FOUND,
    });
  }
}

export class InvalidOrderStatusTransitionException extends BadRequestException {
  constructor(fromStatus: string, toStatus: string) {
    super({
      statusCode: 400,
      message: `Cannot change order status from ${fromStatus} to ${toStatus}`,
      code: OrderErrorCode.INVALID_ORDER_STATUS_TRANSITION,
      error: OrderErrorCode.INVALID_ORDER_STATUS_TRANSITION,
      fromStatus,
      toStatus,
    });
  }
}
