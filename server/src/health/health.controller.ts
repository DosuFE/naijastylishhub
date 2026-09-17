import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { DataSource } from 'typeorm';

import { Public } from '../common/decorators/public.decorator';
import { RedisService } from '../infrastructure/redis/redis.service';

type DependencyState = 'up' | 'down';

@ApiTags('Health')
@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly redis: RedisService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Liveness and dependency check' })
  @ApiResponse({ status: 200, description: 'Service and dependency status' })
  async getHealth() {
    const [database, redis] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    const isHealthy = database === 'up' && redis === 'up';

    return {
      message: isHealthy ? 'All systems operational' : 'Degraded service',
      data: {
        status: isHealthy ? 'ok' : 'degraded',
        service: 'naijastylehub-api',
        environment: process.env.NODE_ENV ?? 'development',
        uptimeSeconds: Math.floor(process.uptime()),
        database,
        redis,
        timestamp: new Date().toISOString(),
      },
    };
  }

  /**
   * `isInitialized` only says the pool was created, not that Neon is still
   * reachable, so this issues a real round trip.
   */
  private async checkDatabase(): Promise<DependencyState> {
    if (!this.dataSource.isInitialized) {
      return 'down';
    }

    try {
      await this.dataSource.query('SELECT 1');
      return 'up';
    } catch {
      return 'down';
    }
  }

  private async checkRedis(): Promise<DependencyState> {
    return (await this.redis.ping()) ? 'up' : 'down';
  }
}
