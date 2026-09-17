import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { ApiPaginatedResponse } from '../../common/decorators/api-paginated-response.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { OrderListQueryDto } from './dto/order-list-query.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

class AdminOrderSummaryDto {}

@ApiTags('Admin · Orders')
@ApiBearerAuth('access-token')
@Roles(Role.ADMIN, Role.SUPER_ADMIN)
@Controller({ path: 'admin/orders', version: '1' })
export class AdminOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List orders for admin fulfillment' })
  @ApiPaginatedResponse(AdminOrderSummaryDto, 'Admin orders')
  @ApiResponse({ status: 403, description: 'Staff role required' })
  async list(@Query() query: OrderListQueryDto) {
    return {
      message: 'Orders retrieved',
      data: await this.ordersService.listForAdmin(query),
    };
  }

  @Get(':orderNumber')
  @ApiOperation({ summary: 'View an order for admin fulfillment' })
  @ApiResponse({ status: 200, description: 'Admin order detail' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  async getByOrderNumber(@Param('orderNumber') orderNumber: string) {
    return {
      message: 'Order retrieved',
      data: await this.ordersService.getDetailForAdmin(orderNumber),
    };
  }

  @Patch(':orderNumber/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update order fulfillment status' })
  @ApiResponse({ status: 200, description: 'Order status updated' })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  async updateStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('orderNumber') orderNumber: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return {
      message: 'Order status updated',
      data: await this.ordersService.updateStatusForAdmin(
        actor,
        orderNumber,
        dto,
      ),
    };
  }
}
