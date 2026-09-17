import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import type { AuditRequestMetadata } from '../audit/types/audit-log.types';
import { AddressesService } from './addresses.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller({ path: 'users/me/addresses', version: '1' })
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  @ApiOperation({ summary: 'List saved addresses for the signed-in user' })
  @ApiResponse({ status: 200, description: 'Address list' })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  async listAddresses(@CurrentUser('id') userId: string) {
    const data = await this.addressesService.listAddresses(userId);

    return {
      message: 'Addresses retrieved',
      data,
    };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a saved address for the signed-in user' })
  @ApiResponse({ status: 201, description: 'Address created' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  @ApiResponse({ status: 409, description: 'Default address conflict' })
  async createAddress(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateAddressDto,
    @Req() request: Request,
  ) {
    const data = await this.addressesService.createAddress(
      actor,
      dto,
      this.auditMetadata(request),
    );

    return {
      message: 'Address created',
      data,
    };
  }

  @Get(':addressId')
  @ApiOperation({ summary: 'Get one saved address for the signed-in user' })
  @ApiResponse({ status: 200, description: 'Address details' })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async getAddress(
    @CurrentUser('id') userId: string,
    @Param('addressId', ParseUUIDPipe) addressId: string,
  ) {
    const data = await this.addressesService.getAddress(userId, addressId);

    return {
      message: 'Address retrieved',
      data,
    };
  }

  @Patch(':addressId/default')
  @ApiOperation({ summary: 'Set an address as the default for its type' })
  @ApiResponse({ status: 200, description: 'Default address updated' })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  @ApiResponse({ status: 409, description: 'Default address conflict' })
  async setDefaultAddress(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('addressId', ParseUUIDPipe) addressId: string,
    @Req() request: Request,
  ) {
    const data = await this.addressesService.setDefaultAddress(
      actor,
      addressId,
      this.auditMetadata(request),
    );

    return {
      message: 'Default address updated',
      data,
    };
  }

  @Patch(':addressId')
  @ApiOperation({ summary: 'Update a saved address for the signed-in user' })
  @ApiResponse({ status: 200, description: 'Address updated' })
  @ApiResponse({ status: 400, description: 'Validation error or empty update' })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  @ApiResponse({ status: 409, description: 'Default address conflict' })
  async updateAddress(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('addressId', ParseUUIDPipe) addressId: string,
    @Body() dto: UpdateAddressDto,
    @Req() request: Request,
  ) {
    const data = await this.addressesService.updateAddress(
      actor,
      addressId,
      dto,
      this.auditMetadata(request),
    );

    return {
      message: 'Address updated',
      data,
    };
  }

  @Delete(':addressId')
  @ApiOperation({ summary: 'Delete a saved address for the signed-in user' })
  @ApiResponse({ status: 200, description: 'Address deleted' })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  async deleteAddress(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('addressId', ParseUUIDPipe) addressId: string,
    @Req() request: Request,
  ) {
    await this.addressesService.deleteAddress(
      actor,
      addressId,
      this.auditMetadata(request),
    );

    return {
      message: 'Address deleted',
      data: null,
    };
  }

  private auditMetadata(request: Request): AuditRequestMetadata {
    return {
      ipAddress: request.ip ?? null,
      userAgent:
        typeof request.headers['user-agent'] === 'string'
          ? request.headers['user-agent']
          : null,
    };
  }
}
