import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';

import { SeedModule } from './seed.module';
import { SeedService } from './seed.service';

/**
 * Entry point for `npm run seed`.
 *
 * Pass `--sync` (or use `npm run seed:sync`) to create missing tables from the
 * entities before seeding. That is opt-in rather than automatic because it
 * lets TypeORM alter the schema, which must never happen by accident.
 */
async function bootstrap(): Promise<void> {
  const logger = new Logger('Seed');
  const context = await NestFactory.createApplicationContext(SeedModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    if (process.argv.includes('--sync')) {
      logger.warn('Synchronising schema from entities before seeding.');
      await context.get(DataSource).synchronize();
    }

    await context.get(SeedService).run();
  } catch (error) {
    if (error instanceof Error && /does not exist/.test(error.message)) {
      logger.error(
        `${error.message} — the schema has not been created yet. Run "npm run seed:sync" to build the tables from the entities first.`,
      );
    } else {
      logger.error('Seed failed', error instanceof Error ? error.stack : error);
    }

    process.exitCode = 1;
  } finally {
    await context.close();
  }
}

void bootstrap();
