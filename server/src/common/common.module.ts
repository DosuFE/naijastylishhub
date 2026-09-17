import { Module } from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';

import { AllExceptionsFilter } from './filters/all-exceptions.filter';
import { ResponseInterceptor } from './interceptors/response.interceptor';

/**
 * Cross-cutting HTTP concerns. Imported once by `AppModule`.
 *
 * Authentication and authorization guards are registered in `AuthModule`:
 * `JwtAuthGuard` then `RolesGuard` (after throttling in `AppModule`).
 *
 * Redis is provided globally by `infrastructure/redis/RedisModule` in `AppModule`.
 */
@Module({
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
  ],
})
export class CommonModule {}
