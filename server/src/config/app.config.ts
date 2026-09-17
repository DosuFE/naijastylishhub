import { registerAs } from '@nestjs/config';

import {
  parseCommaSeparatedOrigins,
  resolveSwaggerEnabled,
} from './env-validation.helpers';

export default registerAs('app', () => {
  const environment = process.env.NODE_ENV ?? 'development';

  return {
    name: 'NaijaStyleHub API',
    environment,
    port: Number(process.env.PORT) || 5000,
    apiPrefix: process.env.API_PREFIX ?? 'api',
    apiVersion: process.env.API_VERSION ?? '1',
    corsOrigins: parseCommaSeparatedOrigins(
      process.env.CORS_ORIGINS ?? 'http://localhost:3000',
    ),
    swaggerEnabled: resolveSwaggerEnabled(
      environment,
      process.env.SWAGGER_ENABLED,
    ),
    throttle: {
      ttlSeconds: Number(process.env.THROTTLE_TTL) || 60,
      limit: Number(process.env.THROTTLE_LIMIT) || 120,
    },
  };
});
