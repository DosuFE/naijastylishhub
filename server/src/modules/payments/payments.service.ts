import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import {
  CacheKeys,
  CacheTtl,
} from '../../common/constants/cache-keys.constant';
import { OrderStatus } from '../../common/enums/order.enum';
import {
  Currency,
  PaymentProvider,
  PaymentStatus,
} from '../../common/enums/payment.enum';
import {
  formatMoneyAmount,
  fromKobo,
  toKobo,
} from '../../common/utils/money.util';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { CartService } from '../cart/cart.service';
import {
  InsufficientStockException,
  InvalidReservationException,
  VariantInactiveException,
  VariantNotFoundException,
} from '../inventory/exceptions/inventory.exceptions';
import { InventoryService } from '../inventory/inventory.service';
import { OrdersService } from '../orders/orders.service';
import { UsersService } from '../users/users.service';
import { Payment } from './entities/payment.entity';
import {
  InvalidWebhookSignatureException,
  OrderNotPayableException,
  PaymentInitializationFailedException,
  PaymentNotFoundException,
  PaymentSettlementInventoryException,
  PaymentVerificationFailedException,
} from './exceptions/payment.exceptions';
import { PaystackClient } from './paystack/paystack.client';
import { verifyPaystackSignature } from './paystack/paystack-signature.util';
import type {
  PaystackVerifyTransaction,
  PaystackWebhookEvent,
} from './paystack/paystack.types';
import {
  safePaymentErrorMetadata,
  truncatePaymentReferenceForLog,
} from './utils/payment-log.util';
import type {
  ClientPaymentStatus,
  InitializePaymentResponse,
  PaymentStatusResponse,
} from './types/payment-response.type';

const PAYABLE_ORDER_STATUSES: readonly OrderStatus[] = [OrderStatus.PENDING];

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    private readonly ordersService: OrdersService,
    private readonly usersService: UsersService,
    private readonly paystackClient: PaystackClient,
    private readonly inventoryService: InventoryService,
    private readonly cartService: CartService,
    private readonly redis: RedisService,
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  async initializePayment(
    userId: string,
    orderNumber: string,
  ): Promise<InitializePaymentResponse> {
    const order = await this.ordersService.findByOrderNumberForUser(
      orderNumber,
      userId,
    );

    if (!PAYABLE_ORDER_STATUSES.includes(order.status)) {
      throw new OrderNotPayableException();
    }

    const payment = await this.requirePendingPaymentForOrder(order.id, userId);

    if (payment.authorizationUrl && payment.accessCode) {
      return {
        authorizationUrl: payment.authorizationUrl,
        accessCode: payment.accessCode,
        reference: payment.reference,
      };
    }

    const user = await this.usersService.findById(userId);

    if (!user?.email) {
      throw new PaymentInitializationFailedException(
        'Your account must have an email address before paying.',
      );
    }

    const callbackUrl = this.buildCallbackUrl();

    try {
      const initialized = await this.paystackClient.initializeTransaction({
        email: user.email,
        amount: toKobo(payment.amount),
        reference: payment.reference,
        currency: payment.currency,
        callback_url: callbackUrl,
      });

      payment.authorizationUrl = initialized.authorization_url;
      payment.accessCode = initialized.access_code;
      payment.initializeResponse = initialized as unknown as Record<
        string,
        unknown
      >;

      await this.payments.save(payment);

      return {
        authorizationUrl: initialized.authorization_url,
        accessCode: initialized.access_code,
        reference: payment.reference,
      };
    } catch {
      throw new PaymentInitializationFailedException();
    }
  }

  async getPaymentStatus(
    userId: string,
    reference: string,
  ): Promise<PaymentStatusResponse> {
    const payment = await this.requirePaymentForUser(reference, userId);

    if (payment.status === PaymentStatus.PENDING) {
      await this.tryVerifyAndSettlePendingPayment(payment.reference);
      const refreshed = await this.requirePaymentForUser(reference, userId);

      return this.toPaymentStatusResponse(refreshed);
    }

    return this.toPaymentStatusResponse(payment);
  }

  async handlePaystackWebhook(
    rawBody: Buffer,
    signature: string | undefined,
    event: PaystackWebhookEvent,
  ): Promise<void> {
    const secretKey = this.paystackClient.getSecretKey();

    if (!verifyPaystackSignature(rawBody, signature, secretKey)) {
      throw new InvalidWebhookSignatureException();
    }

    const eventId = String(event.data.id);

    if (
      await this.redis.exists(CacheKeys.webhookReceipt('paystack', eventId))
    ) {
      return;
    }

    if (event.event === 'charge.success') {
      const verified = await this.paystackClient.verifyTransaction(
        event.data.reference,
      );

      await this.settleSuccessfulPayment(verified, eventId);
    }

    if (event.event === 'charge.failed') {
      await this.markPaymentFailed(
        event.data.reference,
        event.data.gateway_response,
      );
    }

    await this.redis.set(
      CacheKeys.webhookReceipt('paystack', eventId),
      '1',
      CacheTtl.WEBHOOK_RECEIPT,
    );
  }

  private async tryVerifyAndSettlePendingPayment(
    reference: string,
  ): Promise<void> {
    const safeReference = truncatePaymentReferenceForLog(reference);

    try {
      const verified = await this.paystackClient.verifyTransaction(reference);

      if (verified.status === 'success') {
        await this.settleSuccessfulPayment(verified);
        return;
      }

      this.logger.warn(
        `Paystack verification returned non-success status for ${safeReference}: status=${verified.status}`,
      );
    } catch (error) {
      if (error instanceof PaymentVerificationFailedException) {
        throw error;
      }

      if (this.isInventorySettlementFailure(error)) {
        throw new PaymentSettlementInventoryException();
      }

      const { name, message } = safePaymentErrorMetadata(error);

      this.logger.warn(
        `Deferred payment verification for ${safeReference} (${name}): ${message}`,
      );
    }
  }

  private isInventorySettlementFailure(error: unknown): boolean {
    return (
      error instanceof InsufficientStockException ||
      error instanceof InvalidReservationException ||
      error instanceof VariantInactiveException ||
      error instanceof VariantNotFoundException
    );
  }

  private async settleSuccessfulPayment(
    verified: PaystackVerifyTransaction,
    webhookEventId?: string,
  ): Promise<void> {
    const payment = await this.payments.findOne({
      where: { reference: verified.reference },
    });

    if (!payment) {
      throw new PaymentNotFoundException();
    }

    if (payment.status === PaymentStatus.SUCCESSFUL) {
      return;
    }

    this.assertVerifiedTransactionMatchesPayment(payment, verified);

    let userIdForCache = payment.userId;

    await this.dataSource.transaction(async (manager) => {
      const lockedPayment = await manager.findOne(Payment, {
        where: { reference: verified.reference },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lockedPayment) {
        throw new PaymentNotFoundException();
      }

      if (lockedPayment.status === PaymentStatus.SUCCESSFUL) {
        return;
      }

      this.assertVerifiedTransactionMatchesPayment(lockedPayment, verified);

      await this.inventoryService.secureInventoryForOrderSettlement(
        manager,
        lockedPayment.orderId,
      );

      lockedPayment.status = PaymentStatus.SUCCESSFUL;
      lockedPayment.providerReference = String(verified.id);
      lockedPayment.channel = verified.channel ?? null;
      lockedPayment.providerFee = verified.fees
        ? fromKobo(verified.fees)
        : lockedPayment.providerFee;
      lockedPayment.paidAt = verified.paid_at
        ? new Date(verified.paid_at)
        : new Date();
      lockedPayment.verifiedAt = new Date();
      lockedPayment.webhookEventId =
        webhookEventId ?? lockedPayment.webhookEventId;
      lockedPayment.verificationResponse = verified as unknown as Record<
        string,
        unknown
      >;

      await manager.save(Payment, lockedPayment);

      await this.ordersService.markPaidAndProcessing(
        manager,
        lockedPayment.orderId,
        'Payment confirmed via Paystack',
      );

      await this.cartService.clearUserCartInTransaction(
        manager,
        lockedPayment.userId,
      );

      userIdForCache = lockedPayment.userId;
    });

    await this.cartService.invalidateUserCartCache(userIdForCache);
  }

  private async markPaymentFailed(
    reference: string,
    reason?: string,
  ): Promise<void> {
    const payment = await this.payments.findOne({ where: { reference } });

    if (!payment || payment.status === PaymentStatus.SUCCESSFUL) {
      return;
    }

    payment.status = PaymentStatus.FAILED;
    payment.failureReason = reason?.slice(0, 255) ?? 'Payment failed';
    await this.payments.save(payment);
  }

  private assertVerifiedTransactionMatchesPayment(
    payment: Payment,
    verified: PaystackVerifyTransaction,
  ): void {
    if (verified.reference !== payment.reference) {
      throw new PaymentVerificationFailedException(
        'Payment reference mismatch.',
      );
    }

    if (verified.currency !== payment.currency) {
      throw new PaymentVerificationFailedException(
        'Payment currency mismatch.',
      );
    }

    if (verified.status !== 'success') {
      throw new PaymentVerificationFailedException();
    }

    if (toKobo(payment.amount) !== verified.amount) {
      throw new PaymentVerificationFailedException('Payment amount mismatch.');
    }
  }

  private async requirePendingPaymentForOrder(
    orderId: string,
    userId: string,
  ): Promise<Payment> {
    const payment = await this.payments.findOne({
      where: {
        orderId,
        userId,
        provider: PaymentProvider.PAYSTACK,
        status: PaymentStatus.PENDING,
      },
      order: { createdAt: 'DESC' },
    });

    if (!payment) {
      throw new PaymentNotFoundException();
    }

    if (payment.currency !== Currency.NGN) {
      throw new OrderNotPayableException(
        'Only NGN payments are supported right now.',
      );
    }

    return payment;
  }

  private async requirePaymentForUser(
    reference: string,
    userId: string,
  ): Promise<Payment> {
    const payment = await this.payments.findOne({
      where: { reference, userId },
      relations: { order: true },
    });

    if (!payment) {
      throw new PaymentNotFoundException();
    }

    return payment;
  }

  private toPaymentStatusResponse(payment: Payment): PaymentStatusResponse {
    return {
      reference: payment.reference,
      status: this.toClientPaymentStatus(payment.status),
      orderNumber: payment.order.orderNumber,
      orderStatus: payment.order.status,
      amount: formatMoneyAmount(payment.amount),
      currency: payment.currency,
    };
  }

  private toClientPaymentStatus(status: PaymentStatus): ClientPaymentStatus {
    if (status === PaymentStatus.SUCCESSFUL) {
      return 'paid';
    }

    if (status === PaymentStatus.FAILED || status === PaymentStatus.ABANDONED) {
      return 'failed';
    }

    return 'pending';
  }

  private buildCallbackUrl(): string {
    const frontendUrl = this.configService.get<string>(
      'email.frontendUrl',
      'http://localhost:3000',
    );

    return `${frontendUrl.replace(/\/$/, '')}/checkout/payment-callback`;
  }
}
