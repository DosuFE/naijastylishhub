import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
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
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller({ path: 'users', version: '1' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the currently authenticated user profile' })
  @ApiResponse({
    status: 200,
    description: 'Safe profile for the signed-in user',
  })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  async getMe(@CurrentUser('id') userId: string) {
    const profile = await this.usersService.getProfile(userId);

    return {
      message: 'Authenticated user',
      data: profile,
    };
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update the currently authenticated user profile' })
  @ApiResponse({ status: 200, description: 'Updated profile' })
  @ApiResponse({ status: 400, description: 'Validation error or empty update' })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  @ApiResponse({ status: 409, description: 'Phone number already in use' })
  async updateMe(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
    @Req() request: Request,
  ) {
    const profile = await this.usersService.updateProfile(
      actor,
      dto,
      this.auditMetadata(request),
    );

    return {
      message: 'Profile updated',
      data: profile,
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
