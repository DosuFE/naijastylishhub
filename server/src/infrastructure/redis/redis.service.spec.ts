import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';

import { RedisService } from './redis.service';

jest.mock('redis', () => ({
  createClient: jest.fn(() => ({
    on: jest.fn(),
    connect: jest.fn(),
    quit: jest.fn(),
    ping: jest.fn(),
  })),
}));

describe('RedisService key prefix', () => {
  it('applies REDIS_KEY_PREFIX to the shared Redis client', () => {
    const configService = {
      getOrThrow: jest.fn((key: string) => {
        if (key === 'redis.url') {
          return 'redis://localhost:6379';
        }

        throw new Error(`Unexpected key ${key}`);
      }),
      get: jest.fn((key: string) => {
        if (key === 'redis.keyPrefix') {
          return 'nsh';
        }

        return undefined;
      }),
    } as unknown as ConfigService;

    new RedisService(configService);

    expect(createClient).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'redis://localhost:6379',
        keyPrefix: 'nsh:',
      }),
    );
  });
});
