import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { InitializePaymentDto } from './dto/initialize-payment.dto';
import { PaymentsService } from './payments.service';
import type { PaystackWebhookEvent } from './paystack/paystack.types';

@ApiTags('Payments')
@Controller({ path: 'payments', version: '1' })
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('initialize')
  @HttpCode(HttpStatus.CREATED)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Initialize Paystack payment for a pending order' })
  @ApiResponse({
    status: 201,
    description: 'Paystack authorization URL returned',
  })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  async initializePayment(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: InitializePaymentDto,
  ) {
    const data = await this.paymentsService.initializePayment(
      user.id,
      dto.orderNumber,
    );

    return {
      message: 'Payment initialized',
      data,
    };
  }

  @Get(':reference/status')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Get safe payment status for the signed-in customer',
  })
  @ApiResponse({ status: 200, description: 'Payment status' })
  async getPaymentStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('reference') reference: string,
  ) {
    const data = await this.paymentsService.getPaymentStatus(
      user.id,
      reference,
    );

    return {
      message: 'Payment status retrieved',
      data,
    };
  }

  @Public()
  @Post('paystack/webhook')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Paystack webhook receiver' })
  async handlePaystackWebhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-paystack-signature') signature: string | undefined,
    @Body() event: PaystackWebhookEvent,
  ) {
    const rawBody = request.rawBody;

    if (!rawBody) {
      return { message: 'Webhook ignored', data: null };
    }

    await this.paymentsService.handlePaystackWebhook(rawBody, signature, event);

    return { message: 'Webhook processed', data: null };
  }
}
