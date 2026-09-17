import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, In, Repository } from 'typeorm';

import { OrderStatus } from '../../common/enums/order.enum';
import { PaymentStatus } from '../../common/enums/payment.enum';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { paginate } from '../../common/utils/pagination.util';
import { Payment } from '../payments/entities/payment.entity';
import { OrderListQueryDto } from './dto/order-list-query.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { Order } from './entities/order.entity';
import { OrderStatusHistory } from './entities/order-status-history.entity';
import {
  InvalidOrderStatusTransitionException,
  OrderNotFoundException,
} from './exceptions/order.exceptions';
import type {
  AdminOrderDetail,
  AdminOrderSummary,
  CustomerOrderDetail,
  CustomerOrderSummary,
} from './types/order-response.type';
import { canTransitionOrderStatus } from './utils/order-status-transitions.util';
import {
  resolvePrimaryPaymentReference,
  resolvePrimaryPaymentStatus,
  toAdminOrderDetail,
  toAdminOrderSummary,
  toCustomerOrderDetail,
  toCustomerOrderSummary,
} from './utils/to-order-response.util';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orders: Repository<Order>,
    @InjectRepository(Payment)
    private readonly payments: Repository<Payment>,
    private readonly dataSource: DataSource,
  ) {}

  async findByOrderNumberForUser(
    orderNumber: string,
    userId: string,
  ): Promise<Order> {
    const order = await this.orders.findOne({
      where: { orderNumber, userId },
    });

    if (!order) {
      throw new OrderNotFoundException();
    }

    return order;
  }

  async findByIdWithLock(
    manager: EntityManager,
    orderId: string,
  ): Promise<Order> {
    const order = await manager.findOne(Order, {
      where: { id: orderId },
      lock: { mode: 'pessimistic_write' },
    });

    if (!order) {
      throw new OrderNotFoundException();
    }

    return order;
  }

  async markPaidAndProcessing(
    manager: EntityManager,
    orderId: string,
    note: string,
  ): Promise<Order> {
    const order = await this.findByIdWithLock(manager, orderId);

    if (
      order.status === OrderStatus.PROCESSING ||
      order.status === OrderStatus.PAID
    ) {
      return order;
    }

    if (order.status !== OrderStatus.PENDING) {
      throw new OrderNotFoundException();
    }

    const now = new Date();
    const fromStatus = order.status;
    order.status = OrderStatus.PROCESSING;
    order.paidAt = now;
    order.processingAt = now;

    await manager.save(Order, order);
    await manager.save(
      OrderStatusHistory,
      manager.create(OrderStatusHistory, {
        orderId: order.id,
        fromStatus,
        toStatus: OrderStatus.PROCESSING,
        changedById: null,
        note,
      }),
    );

    return order;
  }

  async listForUser(
    userId: string,
    query: OrderListQueryDto,
  ): Promise<PaginatedResult<CustomerOrderSummary>> {
    const qb = this.orders
      .createQueryBuilder('order')
      .where('order.userId = :userId', { userId })
      .orderBy('order.createdAt', query.sortOrder)
      .skip(query.skip)
      .take(query.limit);

    if (query.status) {
      qb.andWhere('order.status = :status', { status: query.status });
    }

    const [orders, totalItems] = await qb.getManyAndCount();

    if (!orders.length) {
      return paginate([], 0, query.page, query.limit);
    }

    const orderIds = orders.map((order) => order.id);
    const [itemCounts, paymentStatuses] = await Promise.all([
      this.loadItemCounts(orderIds),
      this.loadPaymentStatuses(orderIds),
    ]);

    const items = orders.map((order) =>
      toCustomerOrderSummary(
        order,
        itemCounts.get(order.id) ?? 0,
        paymentStatuses.get(order.id) ?? null,
      ),
    );

    return paginate(items, totalItems, query.page, query.limit);
  }

  async getDetailForUser(
    orderNumber: string,
    userId: string,
  ): Promise<CustomerOrderDetail> {
    const order = await this.orders.findOne({
      where: { orderNumber, userId },
      relations: {
        items: true,
        statusHistory: true,
      },
    });

    if (!order) {
      throw new OrderNotFoundException();
    }

    const paymentStatus = await this.loadPaymentStatusForOrder(order.id);

    return toCustomerOrderDetail(order, paymentStatus);
  }

  async listForAdmin(
    query: OrderListQueryDto,
  ): Promise<PaginatedResult<AdminOrderSummary>> {
    const qb = this.orders
      .createQueryBuilder('order')
      .innerJoinAndSelect('order.user', 'user')
      .orderBy('order.createdAt', query.sortOrder)
      .skip(query.skip)
      .take(query.limit);

    if (query.status) {
      qb.andWhere('order.status = :status', { status: query.status });
    }

    const [orders, totalItems] = await qb.getManyAndCount();

    if (!orders.length) {
      return paginate([], 0, query.page, query.limit);
    }

    const orderIds = orders.map((order) => order.id);
    const [itemCounts, paymentStatuses] = await Promise.all([
      this.loadItemCounts(orderIds),
      this.loadPaymentStatuses(orderIds),
    ]);

    const items = orders.map((order) =>
      toAdminOrderSummary(
        order,
        itemCounts.get(order.id) ?? 0,
        paymentStatuses.get(order.id) ?? null,
      ),
    );

    return paginate(items, totalItems, query.page, query.limit);
  }

  async getDetailForAdmin(orderNumber: string): Promise<AdminOrderDetail> {
    const order = await this.orders.findOne({
      where: { orderNumber },
      relations: {
        user: true,
        items: true,
        statusHistory: true,
        payments: true,
      },
    });

    if (!order) {
      throw new OrderNotFoundException();
    }

    const paymentStatus = resolvePrimaryPaymentStatus(order.payments);
    const paymentReference = resolvePrimaryPaymentReference(order.payments);

    return toAdminOrderDetail(order, paymentStatus, paymentReference);
  }

  async updateStatusForAdmin(
    actor: AuthenticatedUser,
    orderNumber: string,
    dto: UpdateOrderStatusDto,
  ): Promise<AdminOrderDetail> {
    await this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { orderNumber },
        lock: { mode: 'pessimistic_write' },
      });

      if (!order) {
        throw new OrderNotFoundException();
      }

      if (order.status === dto.status) {
        return;
      }

      if (!canTransitionOrderStatus(order.status, dto.status)) {
        throw new InvalidOrderStatusTransitionException(
          order.status,
          dto.status,
        );
      }

      const fromStatus = order.status;
      order.status = dto.status;
      this.applyStatusTimestamp(order, dto.status);

      await manager.save(Order, order);
      await manager.save(
        OrderStatusHistory,
        manager.create(OrderStatusHistory, {
          orderId: order.id,
          fromStatus,
          toStatus: dto.status,
          changedById: actor.id,
          note: dto.note?.trim() || null,
        }),
      );
    });

    return this.getDetailForAdmin(orderNumber);
  }

  private applyStatusTimestamp(order: Order, status: OrderStatus): void {
    const now = new Date();

    if (status === OrderStatus.PROCESSING && !order.processingAt) {
      order.processingAt = now;
    }

    if (status === OrderStatus.SHIPPED) {
      order.shippedAt = now;
    }

    if (status === OrderStatus.DELIVERED) {
      order.deliveredAt = now;
    }
  }

  private async loadItemCounts(
    orderIds: string[],
  ): Promise<Map<string, number>> {
    const rows = await this.orders
      .createQueryBuilder('order')
      .select('order.id', 'orderId')
      .addSelect('COUNT(items.id)', 'itemCount')
      .leftJoin('order.items', 'items')
      .where('order.id IN (:...orderIds)', { orderIds })
      .groupBy('order.id')
      .getRawMany<{ orderId: string; itemCount: string }>();

    return new Map(
      rows.map((row) => [row.orderId, Number(row.itemCount ?? 0)]),
    );
  }

  private async loadPaymentStatuses(
    orderIds: string[],
  ): Promise<Map<string, PaymentStatus>> {
    const payments = await this.payments.find({
      where: { orderId: In(orderIds) },
      order: { createdAt: 'DESC' },
    });

    const statuses = new Map<string, PaymentStatus>();

    for (const payment of payments) {
      if (statuses.has(payment.orderId)) {
        if (payment.status === PaymentStatus.SUCCESSFUL) {
          statuses.set(payment.orderId, payment.status);
        }

        continue;
      }

      statuses.set(payment.orderId, payment.status);
    }

    return statuses;
  }

  private async loadPaymentStatusForOrder(
    orderId: string,
  ): Promise<PaymentStatus | null> {
    const payments = await this.payments.find({
      where: { orderId },
      order: { createdAt: 'DESC' },
    });

    return resolvePrimaryPaymentStatus(payments);
  }
}
