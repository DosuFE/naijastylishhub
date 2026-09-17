import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ENTITIES } from './entities';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const synchronize =
          config.get<boolean>('database.synchronize') ?? false;

        if (synchronize) {
          new Logger('DatabaseModule').warn(
            'DATABASE_SYNCHRONIZE is on — TypeORM will alter tables to match entities. Disable this and use migrations before going to production.',
          );
        }

        return {
          type: 'postgres' as const,
          url: config.getOrThrow<string>('database.url'),
          entities: ENTITIES,
          synchronize,
          logging: config.get<boolean>('database.logging') ?? false,

          ssl: config.get<boolean>('database.ssl')
            ? { rejectUnauthorized: false }
            : false,
          extra: {
            max: config.get<number>('database.maxPoolSize') ?? 20,
            // Neon suspends idle compute and can take 10-20s to wake, so the
            // first connection of the day needs a generous window. Idle
            // sockets are recycled because Neon closes them server-side.
            connectionTimeoutMillis: 30_000,
            idleTimeoutMillis: 30_000,
            keepAlive: true,
          },
          autoLoadEntities: false,
          retryAttempts: 5,
          retryDelay: 3_000,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
