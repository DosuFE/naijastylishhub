import { registerAs } from '@nestjs/config';

export default registerAs('redis', () => ({
  url: process.env.REDIS_URL,
  // Applied centrally by RedisService via the node-redis client keyPrefix option.
  keyPrefix: process.env.REDIS_KEY_PREFIX ?? 'nsh',
}));
