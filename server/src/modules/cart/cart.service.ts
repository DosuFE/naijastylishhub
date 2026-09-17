import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

import {
  CacheKeys,
  CacheTtl,
} from '../../common/constants/cache-keys.constant';
import { Currency } from '../../common/enums/payment.enum';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CartItem } from './entities/cart-item.entity';
import { Cart } from './entities/cart.entity';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart-item.dto';
import { CartCatalogService } from './services/cart-catalog.service';
import { GUEST_CART_TTL_MS } from './constants/cart.constants';
import {
  CartItemNotFoundException,
  UnauthorizedCartAccessException,
} from './exceptions/cart.exceptions';
import type {
  CartMutationResult,
  CartOwnerContext,
  CartResponse,
} from './types/cart-response.type';
import {
  isGuestCartExpired,
  toCartResponse,
} from './utils/to-cart-response.util';

interface CachedCartEnvelope {
  version: string;
  cart: CartResponse;
}

interface CartMeta {
  id: string;
  updatedAt: Date;
}

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private readonly carts: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItems: Repository<CartItem>,
    private readonly catalog: CartCatalogService,
    private readonly redis: RedisService,
    private readonly dataSource: DataSource,
  ) {}

  async getCart(context: CartOwnerContext): Promise<CartResponse> {
    const cacheKey = this.cacheKey(context);
    const meta = await this.findCartMeta(context);

    if (!meta) {
      await this.redis.delete(cacheKey);
      return this.emptyCartResponse(context.kind === 'guest');
    }

    const cached = await this.redis.getJson<CachedCartEnvelope>(cacheKey);

    if (cached && cached.version === meta.updatedAt.toISOString()) {
      return cached.cart;
    }

    const cart = await this.loadCartWithItems(meta.id);
    const response = toCartResponse(cart);

    await this.writeCache(context, cart.updatedAt ?? new Date(), response);

    return response;
  }

  async addItem(
    context: CartOwnerContext,
    dto: AddCartItemDto,
  ): Promise<CartResponse> {
    const response = await this.dataSource.transaction(async (manager) => {
      const cart = await this.resolveLockedCart(manager, context);
      const validated = await this.catalog.validateLineInput({
        productId: dto.productId,
        variantId: dto.variantId ?? null,
        quantity: dto.quantity,
        customization: dto.customization,
      });

      const existing = await this.findLockedLine(
        manager,
        cart.id,
        dto.productId,
        dto.variantId ?? null,
      );

      if (existing) {
        const nextQuantity = existing.quantity + dto.quantity;
        this.catalog.validateQuantityChange({
          product: validated.product,
          variant: validated.variant,
          quantity: nextQuantity,
        });

        existing.quantity = nextQuantity;

        if (dto.customization !== undefined) {
          existing.customization = validated.customization;
        }

        if (dto.note !== undefined) {
          existing.note = dto.note ?? null;
        }

        await manager.save(CartItem, existing);
      } else {
        await this.withUniqueViolationRetry(
          manager,
          'cart_item_create',
          () =>
            manager.save(
              CartItem,
              manager.create(CartItem, {
                cartId: cart.id,
                productId: dto.productId,
                variantId: dto.variantId ?? null,
                quantity: dto.quantity,
                unitPrice: validated.unitPrice,
                customization: validated.customization,
                note: dto.note ?? null,
              }),
            ),
          async () => {
            const racedLine = await this.findLockedLine(
              manager,
              cart.id,
              dto.productId,
              dto.variantId ?? null,
            );

            if (!racedLine) {
              throw new CartItemNotFoundException(dto.productId);
            }

            const nextQuantity = racedLine.quantity + dto.quantity;
            this.catalog.validateQuantityChange({
              product: validated.product,
              variant: validated.variant,
              quantity: nextQuantity,
            });

            racedLine.quantity = nextQuantity;

            if (dto.customization !== undefined) {
              racedLine.customization = validated.customization;
            }

            if (dto.note !== undefined) {
              racedLine.note = dto.note ?? null;
            }

            return manager.save(CartItem, racedLine);
          },
        );
      }

      cart.updatedAt = new Date();
      await manager.save(Cart, cart);

      return this.loadCartWithItems(manager, cart.id);
    });

    await this.invalidateCache(context);

    const built = toCartResponse(response);
    await this.writeCache(context, response.updatedAt ?? new Date(), built);

    return built;
  }

  async updateItem(
    context: CartOwnerContext,
    itemId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponse> {
    if (
      dto.quantity === undefined &&
      dto.customization === undefined &&
      dto.note === undefined
    ) {
      return this.getCart(context);
    }

    const cartEntity = await this.dataSource.transaction(async (manager) => {
      const cart = await this.resolveLockedCart(manager, context);
      const item = await this.findLockedItemById(manager, cart.id, itemId);

      if (!item) {
        throw new CartItemNotFoundException(itemId);
      }

      if (dto.quantity !== undefined) {
        await this.catalog.validateLineInput({
          productId: item.productId,
          variantId: item.variantId,
          quantity: dto.quantity,
          customization: item.customization,
        });
        item.quantity = dto.quantity;
      }

      if (dto.customization !== undefined) {
        const validated = await this.catalog.validateLineInput({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          customization: dto.customization,
        });
        item.customization = validated.customization;
      }

      if (dto.note !== undefined) {
        item.note = dto.note;
      }

      cart.updatedAt = new Date();
      await manager.save(CartItem, item);
      await manager.save(Cart, cart);

      return this.loadCartWithItems(manager, cart.id);
    });

    await this.invalidateCache(context);

    const built = toCartResponse(cartEntity);
    await this.writeCache(context, cartEntity.updatedAt ?? new Date(), built);

    return built;
  }

  async removeItem(
    context: CartOwnerContext,
    itemId: string,
  ): Promise<CartResponse> {
    const cartEntity = await this.dataSource.transaction(async (manager) => {
      const cart = await this.resolveLockedCart(manager, context);
      const result = await manager.delete(CartItem, {
        id: itemId,
        cartId: cart.id,
      });

      if (!result.affected) {
        throw new CartItemNotFoundException(itemId);
      }

      cart.updatedAt = new Date();
      await manager.save(Cart, cart);

      return this.loadCartWithItems(manager, cart.id);
    });

    await this.invalidateCache(context);

    const built = toCartResponse(cartEntity);
    await this.writeCache(context, cartEntity.updatedAt ?? new Date(), built);

    return built;
  }

  async clearCart(context: CartOwnerContext): Promise<CartResponse> {
    const cartEntity = await this.dataSource.transaction(async (manager) => {
      const cart = await this.resolveLockedCart(manager, context);

      await manager.delete(CartItem, { cartId: cart.id });
      cart.updatedAt = new Date();
      await manager.save(Cart, cart);

      return this.loadCartWithItems(manager, cart.id);
    });

    await this.invalidateCache(context);

    const built = toCartResponse(cartEntity);
    await this.writeCache(context, cartEntity.updatedAt ?? new Date(), built);

    return built;
  }

  /** Clears a signed-in user's cart inside an existing checkout/payment transaction. */
  async clearUserCartInTransaction(
    manager: EntityManager,
    userId: string,
  ): Promise<void> {
    const cart = await manager
      .createQueryBuilder(Cart, 'cart')
      .setLock('pessimistic_write')
      .where('cart.userId = :userId', { userId })
      .getOne();

    if (!cart) {
      return;
    }

    await manager.delete(CartItem, { cartId: cart.id });
    cart.updatedAt = new Date();
    await manager.save(Cart, cart);
  }

  async invalidateUserCartCache(userId: string): Promise<void> {
    await this.invalidateCache({ kind: 'user', userId });
  }

  async mergeGuestIntoUser(
    userId: string,
    guestSessionId: string | null,
  ): Promise<CartMutationResult> {
    const userContext: CartOwnerContext = { kind: 'user', userId };

    if (!guestSessionId) {
      return {
        cart: await this.getCart(userContext),
        sessionRotated: false,
      };
    }

    const guestContext: CartOwnerContext = {
      kind: 'guest',
      sessionId: guestSessionId,
    };

    const mergedCart = await this.dataSource.transaction(async (manager) => {
      const guestCart = await manager
        .createQueryBuilder(Cart, 'cart')
        .where('cart.sessionId = :sessionId', { sessionId: guestSessionId })
        .getOne();

      let userCart = await manager
        .createQueryBuilder(Cart, 'cart')
        .where('cart.userId = :userId', { userId })
        .getOne();

      if (!userCart) {
        userCart = await this.withUniqueViolationRetry(
          manager,
          'cart_merge_user_create',
          () =>
            manager.save(
              Cart,
              manager.create(Cart, {
                userId,
                currency: Currency.NGN,
                expiresAt: null,
              }),
            ),
          () =>
            manager
              .createQueryBuilder(Cart, 'cart')
              .setLock('pessimistic_write')
              .where('cart.userId = :userId', { userId })
              .getOneOrFail(),
        );
      }

      if (!guestCart || guestCart.userId !== null) {
        return this.loadCartWithItems(manager, userCart.id);
      }

      if (isGuestCartExpired(guestCart)) {
        await manager.delete(CartItem, { cartId: guestCart.id });
        await manager.delete(Cart, { id: guestCart.id });
        return this.loadCartWithItems(manager, userCart.id);
      }

      const lockOrder = [guestCart.id, userCart.id].sort((left, right) =>
        left.localeCompare(right),
      );

      for (const cartId of lockOrder) {
        await manager
          .createQueryBuilder(Cart, 'cart')
          .setLock('pessimistic_write')
          .where('cart.id = :cartId', { cartId })
          .getOne();
      }

      const guestItems = await manager
        .createQueryBuilder(CartItem, 'item')
        .setLock('pessimistic_write')
        .where('item.cartId = :cartId', { cartId: guestCart.id })
        .orderBy('item.id', 'ASC')
        .getMany();

      for (const guestItem of guestItems) {
        const existing = await this.findLockedLine(
          manager,
          userCart.id,
          guestItem.productId,
          guestItem.variantId,
        );

        if (existing) {
          const combinedQuantity = existing.quantity + guestItem.quantity;

          await this.catalog.validateLineInput({
            productId: guestItem.productId,
            variantId: guestItem.variantId,
            quantity: combinedQuantity,
          });

          existing.quantity = combinedQuantity;
          await manager.save(CartItem, existing);
        } else {
          await manager.save(
            CartItem,
            manager.create(CartItem, {
              cartId: userCart.id,
              productId: guestItem.productId,
              variantId: guestItem.variantId,
              quantity: guestItem.quantity,
              unitPrice: guestItem.unitPrice,
              customization: guestItem.customization,
              note: guestItem.note,
            }),
          );
        }
      }

      await manager.delete(CartItem, { cartId: guestCart.id });
      await manager.delete(Cart, { id: guestCart.id });

      userCart.updatedAt = new Date();
      await manager.save(Cart, userCart);

      return this.loadCartWithItems(manager, userCart.id);
    });

    await this.invalidateCache(guestContext);
    await this.invalidateCache(userContext);

    const built = toCartResponse(mergedCart);
    await this.writeCache(
      userContext,
      mergedCart.updatedAt ?? new Date(),
      built,
    );

    return {
      cart: built,
      sessionRotated: true,
    };
  }

  assertCartItemOwnership(
    item: CartItem | null,
    context: CartOwnerContext,
    cart: Cart,
  ): void {
    if (!item || item.cartId !== cart.id) {
      throw new CartItemNotFoundException(item?.id ?? 'unknown');
    }

    if (context.kind === 'user' && cart.userId !== context.userId) {
      throw new UnauthorizedCartAccessException();
    }

    if (context.kind === 'guest' && cart.sessionId !== context.sessionId) {
      throw new UnauthorizedCartAccessException();
    }
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: string }).code === '23505'
    );
  }

  private async withUniqueViolationRetry<T>(
    manager: EntityManager,
    savepoint: string,
    operation: () => Promise<T>,
    recover: () => Promise<T>,
  ): Promise<T> {
    await manager.query(`SAVEPOINT ${savepoint}`);

    try {
      return await operation();
    } catch (error) {
      if (!this.isUniqueViolation(error)) {
        throw error;
      }

      await manager.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
      return recover();
    }
  }

  private async resolveLockedCart(
    manager: EntityManager,
    context: CartOwnerContext,
  ): Promise<Cart> {
    if (context.kind === 'user') {
      let cart = await manager
        .createQueryBuilder(Cart, 'cart')
        .setLock('pessimistic_write')
        .where('cart.userId = :userId', { userId: context.userId })
        .getOne();

      if (!cart) {
        cart = await this.withUniqueViolationRetry(
          manager,
          'cart_user_create',
          () =>
            manager.save(
              Cart,
              manager.create(Cart, {
                userId: context.userId,
                currency: Currency.NGN,
                expiresAt: null,
              }),
            ),
          () =>
            manager
              .createQueryBuilder(Cart, 'cart')
              .setLock('pessimistic_write')
              .where('cart.userId = :userId', { userId: context.userId })
              .getOneOrFail(),
        );
      }

      return cart;
    }

    let cart = await manager
      .createQueryBuilder(Cart, 'cart')
      .setLock('pessimistic_write')
      .where('cart.sessionId = :sessionId', { sessionId: context.sessionId })
      .getOne();

    if (cart && isGuestCartExpired(cart)) {
      await manager.delete(CartItem, { cartId: cart.id });
      await manager.delete(Cart, { id: cart.id });
      cart = null;
    }

    if (!cart) {
      cart = await this.withUniqueViolationRetry(
        manager,
        'cart_guest_create',
        () =>
          manager.save(
            Cart,
            manager.create(Cart, {
              sessionId: context.sessionId,
              currency: Currency.NGN,
              expiresAt: new Date(Date.now() + GUEST_CART_TTL_MS),
            }),
          ),
        () =>
          manager
            .createQueryBuilder(Cart, 'cart')
            .setLock('pessimistic_write')
            .where('cart.sessionId = :sessionId', {
              sessionId: context.sessionId,
            })
            .getOneOrFail(),
      );

      return cart;
    }

    cart.expiresAt = new Date(Date.now() + GUEST_CART_TTL_MS);
    return manager.save(Cart, cart);
  }

  private async findLockedItemById(
    manager: EntityManager,
    cartId: string,
    itemId: string,
  ): Promise<CartItem | null> {
    return manager
      .createQueryBuilder(CartItem, 'item')
      .setLock('pessimistic_write')
      .where('item.id = :itemId', { itemId })
      .andWhere('item.cartId = :cartId', { cartId })
      .getOne();
  }

  private async findLockedLine(
    manager: EntityManager,
    cartId: string,
    productId: string,
    variantId: string | null,
  ): Promise<CartItem | null> {
    const query = manager
      .createQueryBuilder(CartItem, 'item')
      .setLock('pessimistic_write')
      .where('item.cartId = :cartId', { cartId })
      .andWhere('item.productId = :productId', { productId });

    if (variantId) {
      query.andWhere('item.variantId = :variantId', { variantId });
    } else {
      query.andWhere('item.variantId IS NULL');
    }

    return query.getOne();
  }

  private async findCartMeta(
    context: CartOwnerContext,
  ): Promise<CartMeta | null> {
    const where =
      context.kind === 'user'
        ? { userId: context.userId }
        : { sessionId: context.sessionId };

    const cart = await this.carts.findOne({
      where,
      select: { id: true, updatedAt: true, expiresAt: true },
    });

    if (!cart) {
      return null;
    }

    if (context.kind === 'guest' && isGuestCartExpired(cart)) {
      await this.cartItems.delete({ cartId: cart.id });
      await this.carts.delete({ id: cart.id });
      await this.invalidateCache(context);
      return null;
    }

    return { id: cart.id, updatedAt: cart.updatedAt };
  }

  private async loadCartWithItems(
    managerOrCartId: EntityManager | string,
    cartId?: string,
  ): Promise<Cart> {
    const resolvedCartId =
      typeof managerOrCartId === 'string' ? managerOrCartId : cartId!;

    const manager =
      typeof managerOrCartId === 'string'
        ? this.dataSource.manager
        : managerOrCartId;

    const cart = await manager
      .createQueryBuilder(Cart, 'cart')
      .leftJoinAndSelect('cart.items', 'items')
      .leftJoinAndSelect('items.product', 'product')
      .leftJoinAndSelect('product.images', 'images')
      .leftJoinAndSelect('items.variant', 'variant')
      .where('cart.id = :cartId', { cartId: resolvedCartId })
      .orderBy('items.createdAt', 'ASC')
      .addOrderBy('images.position', 'ASC')
      .getOne();

    if (!cart) {
      throw new CartItemNotFoundException(resolvedCartId);
    }

    cart.items = cart.items ?? [];

    return cart;
  }

  private cacheKey(context: CartOwnerContext): string {
    return context.kind === 'user'
      ? CacheKeys.cart(context.userId)
      : CacheKeys.cartSession(context.sessionId);
  }

  private async writeCache(
    context: CartOwnerContext,
    updatedAt: Date,
    cart: CartResponse,
  ): Promise<void> {
    const envelope: CachedCartEnvelope = {
      version: updatedAt.toISOString(),
      cart,
    };

    await this.redis.setJson(this.cacheKey(context), envelope, CacheTtl.CART);
  }

  private async invalidateCache(context: CartOwnerContext): Promise<void> {
    await this.redis.delete(this.cacheKey(context));
  }

  private emptyCartResponse(isGuest = true): CartResponse {
    return {
      id: '',
      currency: Currency.NGN,
      itemCount: 0,
      subtotal: 0,
      items: [],
      isGuest,
      expiresAt: null,
    };
  }

  /**
   * Loads a signed-in user's cart under pessimistic lock for checkout.
   * Returns null when the user has no cart row yet.
   */
  async getLockedUserCartWithItems(
    manager: EntityManager,
    userId: string,
  ): Promise<Cart | null> {
    const cart = await manager
      .createQueryBuilder(Cart, 'cart')
      .setLock('pessimistic_write')
      .where('cart.userId = :userId', { userId })
      .getOne();

    if (!cart) {
      return null;
    }

    return this.loadCartWithItems(manager, cart.id);
  }
}
