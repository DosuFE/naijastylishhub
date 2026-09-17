import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CartModule } from '../cart/cart.module';
import { InventoryModule } from '../inventory/inventory.module';
import { InventoryReservation } from '../inventory/entities/inventory-reservation.entity';
import { OrdersModule } from '../orders/orders.module';
import { UsersModule } from '../users/users.module';
import { Payment } from './entities/payment.entity';
import { PaystackClient } from './paystack/paystack.client';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Payment, InventoryReservation]),
    OrdersModule,
    UsersModule,
    InventoryModule,
    CartModule,
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService, PaystackClient],
  exports: [PaymentsService, TypeOrmModule],
})
export class PaymentsModule {}
