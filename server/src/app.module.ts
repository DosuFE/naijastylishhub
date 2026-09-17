import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { CommonModule } from './common/common.module';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
import {
  appConfig,
  authConfig,
  databaseConfig,
  emailConfig,
  envValidationSchema,
  frontendConfig,
  jwtConfig,
  phoneConfig,
  paymentConfig,
  redisConfig,
  storageConfig,
} from './config';
import oauthConfig from './config/oauth.config';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { StorageModule } from './infrastructure/storage/storage.module';

import { AdminProductsModule } from './modules/admin-products/admin-products.module';
import { AdminsModule } from './modules/admins/admins.module';
import { AuthModule } from './modules/auth/auth.module';
import { BrandsModule } from './modules/brands/brands.module';
import { CartModule } from './modules/cart/cart.module';
import { CheckoutModule } from './modules/checkout/checkout.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ComplaintsModule } from './modules/complaints/complaints.module';
import { DesignersModule } from './modules/designers/designers.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OrdersModule } from './modules/orders/orders.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ProductsModule } from './modules/products/products.module';
import { ReviewsModule } from './modules/reviews/reviews.module';
import { SessionsModule } from './modules/sessions/sessions.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { UsersModule } from './modules/users/users.module';
import { WishlistModule } from './modules/wishlist/wishlist.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [
        appConfig,
        authConfig,
        databaseConfig,
        emailConfig,
        frontendConfig,
        jwtConfig,
        phoneConfig,
        paymentConfig,
        redisConfig,
        storageConfig,
        oauthConfig,
      ],
      validationSchema: envValidationSchema,
      validationOptions: { abortEarly: false },
    }),

    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: (config.get<number>('app.throttle.ttlSeconds') ?? 60) * 1000,
            limit: config.get<number>('app.throttle.limit') ?? 120,
          },
        ],
      }),
    }),

    // Infrastructure
    DatabaseModule,
    RedisModule,
    StorageModule,
    CommonModule,

    // Platform
    HealthModule,
    AuthModule,
    SessionsModule,
    UsersModule,

    // Catalog
    CategoriesModule,
    BrandsModule,
    ProductsModule,
    DesignersModule,
    UploadsModule,

    // Commerce
    InventoryModule,
    CartModule,
    CheckoutModule,
    WishlistModule,
    OrdersModule,
    PaymentsModule,

    // Engagement and support
    ReviewsModule,
    ComplaintsModule,
    NotificationsModule,

    // Governance
    AdminsModule,
    AdminProductsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
