import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { OrderListQueryDto } from './dto/order-list-query.dto';
import { OrdersService } from './orders.service';

class CustomerOrderSummaryDto {}

@ApiTags('Orders')
@ApiBearerAuth('access-token')
@Controller({ path: 'orders', version: '1' })
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List the authenticated customer orders' })
  @ApiPaginatedResponse(CustomerOrderSummaryDto, 'Customer orders')
  @ApiResponse({ status: 401, description: 'Authentication required' })
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: OrderListQueryDto,
  ) {
    return {
      message: 'Orders retrieved',
      data: await this.ordersService.listForUser(user.id, query),
    };
  }

  @Get(':orderNumber')
  @ApiOperation({ summary: 'View a customer order by order number' })
  @ApiResponse({ status: 200, description: 'Order detail' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async getByOrderNumber(
    @CurrentUser() user: AuthenticatedUser,
    @Param('orderNumber') orderNumber: string,
  ) {
    return {
      message: 'Order retrieved',
      data: await this.ordersService.getDetailForUser(orderNumber, user.id),
    };
  }
}
