import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  CacheKeys,
  CacheTtl,
} from '../../common/constants/cache-keys.constant';
import { FulfilmentMethod, OrderStatus } from '../../common/enums/order.enum';
import {
  Currency,
  PaymentProvider,
  PaymentStatus,
} from '../../common/enums/payment.enum';
import {
  generateOrderNumber,
  generatePaymentReference,
} from '../../common/utils/reference.util';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CartService } from '../cart/cart.service';
import { CartItem } from '../cart/entities/cart-item.entity';
import { CartCatalogService } from '../cart/services/cart-catalog.service';
import {
  computeLineTotal,
  hasPriceChanged,
} from '../cart/utils/cart-pricing.util';
import { resolvePrimaryImageUrl } from '../cart/utils/cart-validation.util';
import { InventoryService } from '../inventory/inventory.service';
import { OrderItem } from '../orders/entities/order-item.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderStatusHistory } from '../orders/entities/order-status-history.entity';
import { Payment } from '../payments/entities/payment.entity';
import { AddressesService } from '../users/addresses.service';
import {
  CHECKOUT_IDEMPOTENCY_LOCK_TTL_SECONDS,
  CHECKOUT_RESERVATION_TTL_MS,
} from './constants/checkout.constants';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import {
  CheckoutInProgressException,
  CheckoutPriceChangedException,
  EmptyCartCheckoutException,
} from './exceptions/checkout.exceptions';
import type {
  CheckoutResponse,
  ValidatedCheckoutLine,
} from './types/checkout-response.type';
import {
  buildCheckoutTotals,
  formatMoneyAmount,
} from './utils/checkout-totals.util';
import { toAddressSnapshot } from './utils/to-address-snapshot.util';

@Injectable()
export class CheckoutService {
  constructor(
    private readonly cartService: CartService,
    private readonly catalog: CartCatalogService,
    private readonly addresses: AddressesService,
    private readonly inventory: InventoryService,
    private readonly redis: RedisService,
    private readonly dataSource: DataSource,
  ) {}

  async submitCheckout(
    userId: string,
    dto: CreateCheckoutDto,
    idempotencyKey?: string,
  ): Promise<CheckoutResponse> {
    const normalizedKey = idempotencyKey?.trim();

    if (normalizedKey) {
      const cached = await this.readIdempotentResult(userId, normalizedKey);

      if (cached) {
        return cached;
      }

      const lockAcquired = await this.tryAcquireIdempotencyLock(
        userId,
        normalizedKey,
      );

      if (!lockAcquired) {
        const retryCached = await this.readIdempotentResult(
          userId,
          normalizedKey,
        );

        if (retryCached) {
          return retryCached;
        }

        throw new CheckoutInProgressException();
      }
    }

    try {
      const address = await this.addresses.getAddress(userId, dto.addressId);
      const shippingAddress = toAddressSnapshot(address);

      const previewCart = await this.cartService.getCart({
        kind: 'user',
        userId,
      });

      if (!previewCart.items.length) {
        throw new EmptyCartCheckoutException();
      }

      await this.validateCartItems(
        previewCart.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
          storedUnitPrice: item.unitPrice,
          customization: item.customization,
        })),
      );

      const orderNumber = generateOrderNumber();
      const paymentReference = generatePaymentReference();
      const reservationExpiresAt = new Date(
        Date.now() + CHECKOUT_RESERVATION_TTL_MS,
      );

      const persisted = await this.dataSource.transaction(async (manager) => {
        const cart = await this.cartService.getLockedUserCartWithItems(
          manager,
          userId,
        );

        if (!cart?.items?.length) {
          throw new EmptyCartCheckoutException();
        }

        const lockedLines = await this.validateCartItems(
          cart.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
            storedUnitPrice: Number(item.unitPrice),
            customization: item.customization,
          })),
        );

        const lockedTotals = buildCheckoutTotals(lockedLines);

        const order = await manager.save(
          Order,
          manager.create(Order, {
            orderNumber,
            userId,
            status: OrderStatus.PENDING,
            subtotal: lockedTotals.subtotal,
            discountTotal: 0,
            shippingFee: lockedTotals.shipping,
            taxTotal: 0,
            refundedAmount: 0,
            grandTotal: lockedTotals.total,
            currency: Currency.NGN,
            fulfilmentMethod: FulfilmentMethod.DELIVERY,
            shippingAddress,
            billingAddress: null,
          }),
        );

        await manager.save(
          OrderItem,
          lockedLines.map((line) =>
            manager.create(OrderItem, {
              orderId: order.id,
              productId: line.productId,
              variantId: line.variantId,
              designerId: line.designerId,
              productName: line.productName,
              productSlug: line.productSlug,
              productImageUrl: line.productImageUrl,
              sku: line.sku,
              variantSize: line.variantSize,
              variantColor: line.variantColor,
              unitPrice: line.unitPrice,
              quantity: line.quantity,
              discountAmount: 0,
              lineTotal: line.lineTotal,
              customization: line.customization,
            }),
          ),
        );

        await manager.save(
          OrderStatusHistory,
          manager.create(OrderStatusHistory, {
            orderId: order.id,
            fromStatus: null,
            toStatus: OrderStatus.PENDING,
            changedById: userId,
            note: 'Order created at checkout',
          }),
        );

        const reservationItems = lockedLines
          .filter((line) => line.variantId)
          .map((line) => ({
            variantId: line.variantId!,
            quantity: line.quantity,
            orderId: order.id,
            expiresAt: reservationExpiresAt,
          }));

        if (reservationItems.length) {
          await this.inventory.reserve(reservationItems, manager);
        }

        await manager.save(
          Payment,
          manager.create(Payment, {
            reference: paymentReference,
            orderId: order.id,
            userId,
            provider: PaymentProvider.PAYSTACK,
            status: PaymentStatus.PENDING,
            amount: lockedTotals.total,
            currency: Currency.NGN,
            providerFee: 0,
            refundedAmount: 0,
          }),
        );

        return {
          order,
          totals: lockedTotals,
        };
      });

      const response = this.toCheckoutResponse(
        orderNumber,
        paymentReference,
        persisted.totals,
      );

      if (normalizedKey) {
        await this.storeIdempotentResult(userId, normalizedKey, response);
      }

      return response;
    } finally {
      if (normalizedKey) {
        await this.releaseIdempotencyLock(userId, normalizedKey);
      }
    }
  }

  private async validateCartItems(
    items: Array<{
      productId: string;
      variantId: string | null;
      quantity: number;
      storedUnitPrice: number;
      customization: CartItem['customization'];
    }>,
  ): Promise<ValidatedCheckoutLine[]> {
    const lines: ValidatedCheckoutLine[] = [];

    for (const item of items) {
      const validated = await this.catalog.validateLineInput({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
        customization: item.customization,
      });

      if (hasPriceChanged(item.storedUnitPrice, validated.unitPrice)) {
        throw new CheckoutPriceChangedException();
      }

      const unitPrice = validated.unitPrice;
      const variant = validated.variant;

      lines.push({
        productId: validated.product.id,
        variantId: variant?.id ?? null,
        quantity: item.quantity,
        unitPrice,
        lineTotal: computeLineTotal(unitPrice, item.quantity),
        productName: validated.product.name,
        productSlug: validated.product.slug,
        productImageUrl: resolvePrimaryImageUrl(validated.product),
        sku: variant?.sku ?? validated.product.sku,
        variantSize: variant?.size ?? null,
        variantColor: variant?.color ?? null,
        designerId: validated.product.designerId,
        customization: validated.customization,
      });
    }

    return lines;
  }

  private toCheckoutResponse(
    orderNumber: string,
    paymentReference: string,
    totals: { subtotal: number; shipping: number; total: number },
  ): CheckoutResponse {
    return {
      orderNumber,
      paymentReference,
      status: OrderStatus.PENDING,
      subtotal: formatMoneyAmount(totals.subtotal),
      shipping: formatMoneyAmount(totals.shipping),
      total: formatMoneyAmount(totals.total),
      currency: Currency.NGN,
    };
  }

  private idempotencyCacheKey(userId: string, idempotencyKey: string): string {
    return CacheKeys.checkoutIdempotency(userId, idempotencyKey);
  }

  private idempotencyLockKey(userId: string, idempotencyKey: string): string {
    return `${this.idempotencyCacheKey(userId, idempotencyKey)}:lock`;
  }

  private async readIdempotentResult(
    userId: string,
    idempotencyKey: string,
  ): Promise<CheckoutResponse | null> {
    return this.redis.getJson<CheckoutResponse>(
      this.idempotencyCacheKey(userId, idempotencyKey),
    );
  }

  private async storeIdempotentResult(
    userId: string,
    idempotencyKey: string,
    response: CheckoutResponse,
  ): Promise<void> {
    await this.redis.setJson(
      this.idempotencyCacheKey(userId, idempotencyKey),
      response,
      CacheTtl.CHECKOUT_IDEMPOTENCY,
    );
  }

  private async tryAcquireIdempotencyLock(
    userId: string,
    idempotencyKey: string,
  ): Promise<boolean> {
    const lockCount = await this.redis.incrementWithTtl(
      this.idempotencyLockKey(userId, idempotencyKey),
      CHECKOUT_IDEMPOTENCY_LOCK_TTL_SECONDS,
    );

    return lockCount === 1;
  }

  private async releaseIdempotencyLock(
    userId: string,
    idempotencyKey: string,
  ): Promise<void> {
    await this.redis.delete(this.idempotencyLockKey(userId, idempotencyKey));
  }
}
