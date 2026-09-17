import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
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
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AdminsService } from './admins.service';
import { AdminUserListQueryDto, BlockUserDto, UpdateUserRoleDto } from './dto';
import type { AuditRequestMetadata } from '../audit/types/audit-log.types';

@ApiTags('Admin · Users')
@ApiBearerAuth('access-token')
@Roles(Role.ADMIN, Role.SUPER_ADMIN)
@Controller({ path: 'admins', version: '1' })
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @Get('users')
  @ApiOperation({ summary: 'List users for administrative moderation' })
  @ApiResponse({ status: 200, description: 'Paginated user list' })
  @ApiResponse({ status: 403, description: 'Staff role required' })
  async listUsers(@Query() query: AdminUserListQueryDto) {
    return {
      message: 'Users retrieved',
      data: await this.adminsService.listUsers(query),
    };
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'View a single user administrative profile' })
  @ApiResponse({ status: 200, description: 'User profile' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUser(@Param('id', ParseUUIDPipe) id: string) {
    return {
      message: 'User retrieved',
      data: await this.adminsService.getUser(id),
    };
  }

  @Patch('users/:id/block')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Block a user account' })
  @ApiResponse({ status: 200, description: 'User blocked' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async blockUser(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: BlockUserDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return {
      message: 'User blocked',
      data: await this.adminsService.blockUser(
        actor,
        id,
        dto.reason,
        this.auditMetadata(request),
      ),
    };
  }

  @Patch('users/:id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate and unblock a user account' })
  @ApiResponse({ status: 200, description: 'User activated' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async activateUser(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return {
      message: 'User activated',
      data: await this.adminsService.activateUser(
        actor,
        id,
        this.auditMetadata(request),
      ),
    };
  }

  @Patch('users/:id/role')
  @Roles(Role.SUPER_ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change a user role (super admin only)' })
  @ApiResponse({ status: 200, description: 'Role updated' })
  @ApiResponse({ status: 403, description: 'Super admin required' })
  async updateUserRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser() actor: AuthenticatedUser,
    @Req() request: Request,
  ) {
    return {
      message: 'User role updated',
      data: await this.adminsService.updateUserRole(
        actor,
        id,
        dto.role,
        this.auditMetadata(request),
      ),
    };
  }

  private auditMetadata(request: Request): AuditRequestMetadata {
    return {
      ipAddress: request.ip ?? null,
      userAgent: request.get('user-agent') ?? null,
    };
  }
}
