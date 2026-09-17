import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createClient } from 'redis';

import redisConfig from '../../config/redis.config';
import { RedisModule } from './redis.module';
import { RedisService } from './redis.service';

jest.mock('redis', () => {
  const client = {
    isOpen: false,
    connect: jest.fn(() => {
      client.isOpen = true;
      return Promise.resolve(undefined);
    }),
    quit: jest.fn(() => {
      client.isOpen = false;
      return Promise.resolve(undefined);
    }),
    ping: jest.fn(() => Promise.resolve('PONG')),
    on: jest.fn(),
    set: jest.fn(),
    get: jest.fn(),
    del: jest.fn(),
    exists: jest.fn(),
    expire: jest.fn(),
    sAdd: jest.fn(),
    sRem: jest.fn(),
    sMembers: jest.fn(),
    multi: jest.fn(),
    scanIterator: jest.fn(),
  };

  return {
    createClient: jest.fn(() => client),
  };
});

describe('RedisModule — singleton infrastructure (Phase 2.2.12.5.1)', () => {
  beforeEach(() => {
    jest.mocked(createClient).mockClear();
    process.env.REDIS_URL = 'redis://127.0.0.1:6379';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('registers one RedisService instance and one underlying client', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [redisConfig],
        }),
        RedisModule,
      ],
    }).compile();

    await module.init();

    const first = module.get(RedisService);
    const second = module.get(RedisService);

    expect(first).toBe(second);
    expect(createClient).toHaveBeenCalledTimes(1);

    await module.close();
  });

  it('does not register a second client when RedisModule is imported twice', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [redisConfig],
        }),
        RedisModule,
        RedisModule,
      ],
    }).compile();

    await module.init();

    expect(createClient).toHaveBeenCalledTimes(1);

    await module.close();
  });
});
