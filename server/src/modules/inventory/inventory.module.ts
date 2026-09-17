import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Product } from '../products/entities/product.entity';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { ProductsModule } from '../products/products.module';
import { InventoryReservation } from './entities/inventory-reservation.entity';
import { InventoryService } from './inventory.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([InventoryReservation, ProductVariant, Product]),
    forwardRef(() => ProductsModule),
  ],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
