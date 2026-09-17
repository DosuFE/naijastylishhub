import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, RedisClientType } from 'redis';

/**
 * The single Redis connection for the whole process. Every feature that needs
 * Redis goes through this service — sessions, caching, rate limiting and
 * queues must not each open their own client.
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);

  private readonly client: RedisClientType;

  constructor(private readonly configService: ConfigService) {
    const url = this.configService.getOrThrow<string>('redis.url');
    const keyPrefix = this.configService.get<string>('redis.keyPrefix');

    this.client = createClient({
      url,
      ...(keyPrefix
        ? {
            keyPrefix: keyPrefix.endsWith(':') ? keyPrefix : `${keyPrefix}:`,
          }
        : {}),
      socket: {
        // Redis Cloud drops idle connections; back off instead of hammering it.
        reconnectStrategy: (retries) => Math.min(retries * 200, 5_000),
        keepAlive: true,
        keepAliveInitialDelay: 30_000,
      },
    });

    this.client.on('error', (error: Error) => {
      this.logger.error(`Redis error: ${error.message}`);
    });

    this.client.on('ready', () => {
      this.logger.log('Redis connection established');
    });

    this.client.on('reconnecting', () => {
      this.logger.warn('Redis reconnecting...');
    });
  }

  async onModuleInit(): Promise<void> {
    if (!this.client.isOpen) {
      await this.client.connect();
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client.isOpen) {
      await this.client.quit();
    }
  }

  getClient(): RedisClientType {
    return this.client;
  }

  async ping(): Promise<boolean> {
    try {
      return (await this.client.ping()) === 'PONG';
    } catch {
      return false;
    }
  }

  // ---------- Strings ----------

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.set(key, value, { EX: ttlSeconds });
      return;
    }

    await this.client.set(key, value);
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async setJson<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    await this.set(key, JSON.stringify(value), ttlSeconds);
  }

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.client.get(key);

    if (raw === null) {
      return null;
    }

    try {
      return JSON.parse(raw) as T;
    } catch {
      // A corrupt value is worse than a cache miss; drop it and move on.
      this.logger.warn(`Discarding unparseable cache entry at "${key}"`);
      await this.delete(key);
      return null;
    }
  }

  async delete(...keys: string[]): Promise<void> {
    if (keys.length) {
      await this.client.del(keys);
    }
  }

  async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    await this.client.expire(key, ttlSeconds);
  }

  // ---------- Sets ----------

  async setAdd(key: string, ...members: string[]): Promise<void> {
    if (members.length) {
      await this.client.sAdd(key, members);
    }
  }

  async setRemove(key: string, ...members: string[]): Promise<void> {
    if (members.length) {
      await this.client.sRem(key, members);
    }
  }

  async setMembers(key: string): Promise<string[]> {
    return this.client.sMembers(key);
  }

  // ---------- Counters ----------

  /**
   * Increments a counter and applies the TTL on first write. Used for
   * distributed rate limiting and login-attempt throttling.
   */
  async incrementWithTtl(key: string, ttlSeconds: number): Promise<number> {
    const [count] = await this.client
      .multi()
      .incr(key)
      .expire(key, ttlSeconds, 'NX')
      .exec();

    return Number(count);
  }

  /** Deletes every key matching a pattern without blocking Redis on KEYS. */
  async deleteByPattern(pattern: string): Promise<number> {
    let deleted = 0;

    for await (const key of this.client.scanIterator({
      MATCH: pattern,
      COUNT: 200,
    })) {
      await this.client.del(key);
      deleted += 1;
    }

    return deleted;
  }
}
