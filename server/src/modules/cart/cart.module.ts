import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { Product } from '../products/entities/product.entity';
import { ProductVariant } from '../products/entities/product-variant.entity';
import { SessionsModule } from '../sessions/sessions.module';
import { UsersModule } from '../users/users.module';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { OptionalJwtAuthGuard } from './guards/optional-jwt-auth.guard';
import { CartCatalogService } from './services/cart-catalog.service';
import { CartSessionService } from './services/cart-session.service';
import { CartItem } from './entities/cart-item.entity';
import { Cart } from './entities/cart.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Cart, CartItem, Product, ProductVariant]),
    AuthModule,
    UsersModule,
    SessionsModule,
  ],
  controllers: [CartController],
  providers: [
    CartService,
    CartCatalogService,
    CartSessionService,
    OptionalJwtAuthGuard,
  ],
  exports: [CartService, CartCatalogService, TypeOrmModule],
})
export class CartModule {}
