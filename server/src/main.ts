import { Logger, ValidationPipe, VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { resolve } from 'path';

import { AppModule } from './app.module';
import { resolveCorsOriginOption } from './config/env-validation.helpers';
import { buildSwaggerConfig, SWAGGER_PATH } from './config/swagger.config';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });
  const config = app.get(ConfigService);
  const logger = new Logger('Bootstrap');

  const port = config.get<number>('app.port', 5000);
  const apiPrefix = config.get<string>('app.apiPrefix', 'api');
  const corsOrigins = config.get<string[]>('app.corsOrigins', []);
  const isProduction = config.get<string>('app.environment') === 'production';

  app.use(
    helmet({
      // Swagger UI loads inline styles and scripts, so CSP is only enforced
      // where the docs are not served.
      contentSecurityPolicy: isProduction ? undefined : false,
      crossOriginEmbedderPolicy: false,
    }),
  );

  app.use(compression());
  app.use(cookieParser());

  // Serves listing photography while the local storage driver is active. A
  // production deployment points STORAGE_DRIVER at object storage instead, and
  // this route simply goes unused.
  if (config.get<string>('storage.driver') === 'local') {
    app.useStaticAssets(
      resolve(config.get<string>('storage.localDir', 'uploads')),
      {
        prefix: '/uploads/',
        // Immutable filenames carry random entropy, so they can cache hard.
        maxAge: '30d',
        index: false,
      },
    );
  }

  app.enableCors({
    origin: resolveCorsOriginOption(corsOrigins, isProduction),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  // Sits behind Cloudflare/a load balancer, so `request.ip` must come from
  // the forwarded header rather than the proxy's own address.
  app.set('trust proxy', 1);

  app.setGlobalPrefix(apiPrefix);

  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: config.get<string>('app.apiVersion', '1'),
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: false },
      // Validation messages describe the field, not the value, so nothing a
      // client submitted is echoed back in production error responses.
      disableErrorMessages: false,
    }),
  );

  app.enableShutdownHooks();

  const swaggerEnabled = config.get<boolean>('app.swaggerEnabled', false);

  if (swaggerEnabled) {
    const document = SwaggerModule.createDocument(app, buildSwaggerConfig());

    SwaggerModule.setup(SWAGGER_PATH, app, document, {
      swaggerOptions: { persistAuthorization: true },
    });
  }

  await app.listen(port);

  logger.log(`NaijaStyleHub API listening on http://localhost:${port}`);

  if (swaggerEnabled) {
    logger.log(`Swagger docs at http://localhost:${port}/${SWAGGER_PATH}`);
  }

  logger.log(`Health check at http://localhost:${port}/${apiPrefix}/v1/health`);
}

void bootstrap();
