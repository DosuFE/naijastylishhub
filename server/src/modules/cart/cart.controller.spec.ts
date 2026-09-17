import { Test, TestingModule } from '@nestjs/testing';

import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartSessionService } from './services/cart-session.service';
import { OptionalJwtAuthGuard } from './guards/optional-jwt-auth.guard';
import { Role } from '../../common/enums/role.enum';
import { Currency } from '../../common/enums/payment.enum';

describe('CartController', () => {
  let controller: CartController;
  let cartService: jest.Mocked<
    Pick<
      CartService,
      | 'getCart'
      | 'addItem'
      | 'updateItem'
      | 'removeItem'
      | 'clearCart'
      | 'mergeGuestIntoUser'
    >
  >;
  let cartSessionService: jest.Mocked<
    Pick<
      CartSessionService,
      | 'readSessionId'
      | 'issueSession'
      | 'writeSessionCookie'
      | 'clearSessionCookie'
    >
  >;

  const cartResponse = {
    id: 'cart-1',
    currency: Currency.NGN,
    itemCount: 0,
    subtotal: 0,
    items: [],
    isGuest: true,
    expiresAt: null,
  };

  beforeEach(async () => {
    cartService = {
      getCart: jest.fn().mockResolvedValue(cartResponse),
      addItem: jest.fn().mockResolvedValue(cartResponse),
      updateItem: jest.fn().mockResolvedValue(cartResponse),
      removeItem: jest.fn().mockResolvedValue(cartResponse),
      clearCart: jest.fn().mockResolvedValue(cartResponse),
      mergeGuestIntoUser: jest.fn().mockResolvedValue({
        cart: { ...cartResponse, isGuest: false },
        sessionRotated: true,
      }),
    };

    cartSessionService = {
      readSessionId: jest.fn().mockReturnValue(null),
      issueSession: jest.fn().mockReturnValue({
        sessionId: 'guest-session',
        isNew: true,
        rotated: false,
      }),
      writeSessionCookie: jest.fn(),
      clearSessionCookie: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CartController],
      providers: [
        { provide: CartService, useValue: cartService },
        { provide: CartSessionService, useValue: cartSessionService },
      ],
    })
      .overrideGuard(OptionalJwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(CartController);
  });

  it('creates a guest session cookie on first cart read', async () => {
    const response = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    };

    await controller.getCart(
      undefined,
      { cookies: {} } as never,
      response as never,
    );

    expect(cartSessionService.issueSession).toHaveBeenCalled();
    expect(cartSessionService.writeSessionCookie).toHaveBeenCalledWith(
      response,
      'guest-session',
    );
    expect(cartService.getCart).toHaveBeenCalledWith({
      kind: 'guest',
      sessionId: 'guest-session',
    });
  });

  it('scopes authenticated traffic to the user id', async () => {
    const response = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    };

    await controller.getCart(
      { id: 'user-1', email: 'ada@example.com', role: Role.CUSTOMER },
      { cookies: {} } as never,
      response as never,
    );

    expect(cartService.getCart).toHaveBeenCalledWith({
      kind: 'user',
      userId: 'user-1',
    });
    expect(cartSessionService.clearSessionCookie).toHaveBeenCalled();
  });
});
