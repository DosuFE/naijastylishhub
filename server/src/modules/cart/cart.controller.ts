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
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { CART_SESSION_COOKIE } from './constants/cart.constants';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart-item.dto';
import { OptionalJwtAuthGuard } from './guards/optional-jwt-auth.guard';
import { CartSessionService } from './services/cart-session.service';
import { CartService } from './cart.service';
import type { CartOwnerContext } from './types/cart-response.type';

@ApiTags('Cart')
@Controller({ path: 'cart', version: '1' })
export class CartController {
  constructor(
    private readonly cartService: CartService,
    private readonly cartSessionService: CartSessionService,
  ) {}

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  @ApiOperation({
    summary: 'Get the current cart (guest cookie or signed-in user)',
  })
  @ApiCookieAuth(CART_SESSION_COOKIE)
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 200, description: 'Cart snapshot' })
  async getCart(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { context, setCookie } = this.resolveContext(user, request, response);
    const data = await this.cartService.getCart(context);

    if (setCookie) {
      this.cartSessionService.writeSessionCookie(response, setCookie);
    }

    return {
      message: 'Cart retrieved',
      data,
    };
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Post('items')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add or increment a cart line' })
  @ApiCookieAuth(CART_SESSION_COOKIE)
  @ApiBearerAuth('access-token')
  @ApiResponse({ status: 201, description: 'Cart updated' })
  async addItem(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Body() dto: AddCartItemDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { context, setCookie } = this.resolveContext(user, request, response);
    const data = await this.cartService.addItem(context, dto);

    if (setCookie) {
      this.cartSessionService.writeSessionCookie(response, setCookie);
    }

    return {
      message: 'Item added to cart',
      data,
    };
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Patch('items/:itemId')
  @ApiOperation({ summary: 'Update a cart line quantity or personalization' })
  @ApiCookieAuth(CART_SESSION_COOKIE)
  @ApiBearerAuth('access-token')
  async updateItem(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() dto: UpdateCartItemDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { context, setCookie } = this.resolveContext(user, request, response);
    const data = await this.cartService.updateItem(context, itemId, dto);

    if (setCookie) {
      this.cartSessionService.writeSessionCookie(response, setCookie);
    }

    return {
      message: 'Cart item updated',
      data,
    };
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Delete('items/:itemId')
  @ApiOperation({ summary: 'Remove one cart line' })
  @ApiCookieAuth(CART_SESSION_COOKIE)
  @ApiBearerAuth('access-token')
  async removeItem(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { context, setCookie } = this.resolveContext(user, request, response);
    const data = await this.cartService.removeItem(context, itemId);

    if (setCookie) {
      this.cartSessionService.writeSessionCookie(response, setCookie);
    }

    return {
      message: 'Cart item removed',
      data,
    };
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Delete()
  @ApiOperation({ summary: 'Clear all items from the cart' })
  @ApiCookieAuth(CART_SESSION_COOKIE)
  @ApiBearerAuth('access-token')
  async clearCart(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { context, setCookie } = this.resolveContext(user, request, response);
    const data = await this.cartService.clearCart(context);

    if (setCookie) {
      this.cartSessionService.writeSessionCookie(response, setCookie);
    }

    return {
      message: 'Cart cleared',
      data,
    };
  }

  @Post('merge')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Merge the guest cart into the signed-in user cart after login',
  })
  @ApiCookieAuth(CART_SESSION_COOKIE)
  @ApiResponse({ status: 200, description: 'Carts merged' })
  @ApiResponse({ status: 401, description: 'A valid access token is required' })
  async mergeCart(
    @CurrentUser('id') userId: string,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const guestSessionId = this.cartSessionService.readSessionId(
      request.cookies?.[CART_SESSION_COOKIE] as string | undefined,
    );

    const result = await this.cartService.mergeGuestIntoUser(
      userId,
      guestSessionId,
    );

    this.cartSessionService.clearSessionCookie(response);

    return {
      message: 'Guest cart merged',
      data: result.cart,
    };
  }

  private resolveContext(
    user: AuthenticatedUser | undefined,
    request: Request,
    response: Response,
  ): { context: CartOwnerContext; setCookie?: string } {
    if (user?.id) {
      this.cartSessionService.clearSessionCookie(response);

      return {
        context: { kind: 'user', userId: user.id },
      };
    }

    const rawCookie = request.cookies?.[CART_SESSION_COOKIE] as
      string | undefined;
    const existingSessionId = this.cartSessionService.readSessionId(rawCookie);
    const session = this.cartSessionService.issueSession(existingSessionId);

    return {
      context: { kind: 'guest', sessionId: session.sessionId },
      setCookie: session.isNew ? session.sessionId : undefined,
    };
  }
}
