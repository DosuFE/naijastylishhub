import {
  Controller,
  ForbiddenException,
  Get,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { ExecutionContext } from '@nestjs/common';

import { Role } from '../enums/role.enum';
import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { Roles } from '../decorators/roles.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;

  const customerUser: AuthenticatedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'customer@example.com',
    role: Role.CUSTOMER,
  };

  const adminUser: AuthenticatedUser = {
    id: '22222222-2222-2222-2222-222222222222',
    email: 'admin@example.com',
    role: Role.ADMIN,
  };

  @Controller('roles-guard-test')
  class NoRolesController {
    @Get()
    openRoute() {
      return true;
    }
  }

  @Controller('roles-guard-test')
  class AdminOnlyController {
    @Get()
    @Roles(Role.ADMIN)
    adminRoute() {
      return true;
    }
  }

  @Controller('roles-guard-test')
  class StaffController {
    @Get()
    @Roles(Role.ADMIN, Role.SUPER_ADMIN)
    staffRoute() {
      return true;
    }
  }

  const createContext = (
    handler: object,
    controllerClass: object,
    user?: AuthenticatedUser,
  ): ExecutionContext =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
      getHandler: () => handler,
      getClass: () => controllerClass,
    }) as ExecutionContext;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [RolesGuard, Reflector],
    }).compile();

    guard = module.get(RolesGuard);
  });

  it('allows access when the route has no @Roles metadata', () => {
    const handler = NoRolesController.prototype.openRoute;

    expect(
      guard.canActivate(createContext(handler, NoRolesController, undefined)),
    ).toBe(true);
  });

  it('allows access when the authenticated user has a required role', () => {
    const handler = AdminOnlyController.prototype.adminRoute;

    expect(
      guard.canActivate(createContext(handler, AdminOnlyController, adminUser)),
    ).toBe(true);
  });

  it('rejects access with 403 when the authenticated user lacks a required role', () => {
    const handler = AdminOnlyController.prototype.adminRoute;

    expect(() =>
      guard.canActivate(
        createContext(handler, AdminOnlyController, customerUser),
      ),
    ).toThrow(
      new ForbiddenException(
        'You do not have permission to perform this action',
      ),
    );
  });

  it('rejects access with 403 when @Roles is present but no user is attached', () => {
    const handler = AdminOnlyController.prototype.adminRoute;

    expect(() =>
      guard.canActivate(createContext(handler, AdminOnlyController)),
    ).toThrow(new ForbiddenException('Authentication required'));
  });

  it('allows access when the user role matches one of several required roles', () => {
    const handler = StaffController.prototype.staffRoute;

    expect(
      guard.canActivate(
        createContext(handler, StaffController, {
          ...customerUser,
          role: Role.SUPER_ADMIN,
        }),
      ),
    ).toBe(true);

    expect(
      guard.canActivate(createContext(handler, StaffController, adminUser)),
    ).toBe(true);
  });

  it('does not throw UnauthorizedException — authentication is JwtAuthGuard responsibility', () => {
    const handler = AdminOnlyController.prototype.adminRoute;

    try {
      guard.canActivate(createContext(handler, AdminOnlyController));
      fail('Expected ForbiddenException');
    } catch (error) {
      expect(error).toBeInstanceOf(ForbiddenException);
      expect(error).not.toBeInstanceOf(UnauthorizedException);
    }
  });

  it('reads @Roles metadata applied at handler declaration time', () => {
    const handler = AdminOnlyController.prototype.adminRoute;

    expect(Reflect.getMetadata(ROLES_KEY, handler)).toEqual([Role.ADMIN]);
  });
});
