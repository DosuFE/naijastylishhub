import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import {
  appConfig,
  databaseConfig,
  envValidationSchema,
  jwtConfig,
  redisConfig,
} from '../../config';
import { Category } from '../../modules/categories/entities/category.entity';
import { StorePlan } from '../../modules/designers/entities/store-plan.entity';
import { DatabaseModule } from '../database.module';
import { SeedService } from './seed.service';

/**
 * Standalone context for the seed command.
 *
 * Deliberately not part of `AppModule` — seeding only needs configuration and
 * a database connection, so booting Redis, throttling and the HTTP stack for a
 * one-shot CLI would only add ways for it to fail.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [appConfig, databaseConfig, jwtConfig, redisConfig],
      validationSchema: envValidationSchema,
      validationOptions: { abortEarly: false },
    }),
    DatabaseModule,
    TypeOrmModule.forFeature([Category, StorePlan]),
  ],
  providers: [SeedService],
})
export class SeedModule {}
