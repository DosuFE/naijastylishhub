import * as Joi from 'joi';

import {
  isJwtPlaceholderSecret,
  isLocalhostUrl,
  isValidEmailFrom,
  parseCommaSeparatedOrigins,
  resolveEmailProvider,
} from './env-validation.helpers';

const frontendUrlSchema = Joi.string()
  .uri({ scheme: ['http', 'https'] })
  .custom((value, helpers) => {
    const normalized = value.trim();

    if (!normalized) {
      return helpers.error('any.invalid');
    }

    return normalized;
  });

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),

  PORT: Joi.number().default(5000),

  API_PREFIX: Joi.string().default('api'),
  API_VERSION: Joi.string().default('1'),

  CORS_ORIGINS: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.string()
      .required()
      .custom((value, helpers) => {
        if (parseCommaSeparatedOrigins(value).length === 0) {
          return helpers.error('any.invalid');
        }

        return value;
      }),
    otherwise: Joi.string().default('http://localhost:3000'),
  }),

  FRONTEND_URL: Joi.when('NODE_ENV', {
    is: 'production',
    then: frontendUrlSchema.required().custom((value, helpers) => {
      if (isLocalhostUrl(value)) {
        return helpers.error('any.invalid');
      }

      return value;
    }),
    otherwise: frontendUrlSchema.default('http://localhost:3000'),
  }),

  SWAGGER_ENABLED: Joi.string().valid('true', 'false').optional(),

  DATABASE_URL: Joi.string().required(),
  DATABASE_SSL: Joi.boolean().default(true),
  DATABASE_SYNCHRONIZE: Joi.boolean().default(false),
  DATABASE_LOGGING: Joi.boolean().default(false),
  DATABASE_MAX_POOL_SIZE: Joi.number().default(20),

  REDIS_URL: Joi.string().required(),

  JWT_ACCESS_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_ACCESS_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),
  JWT_ISSUER: Joi.string().default('naijastylehub'),
  JWT_AUDIENCE: Joi.string().default('naijastylehub-client'),

  AUTH_LOGIN_MAX_ATTEMPTS: Joi.number().default(5),
  AUTH_LOGIN_LOCKOUT_SECONDS: Joi.number().default(900),
  AUTH_LOGIN_ATTEMPT_WINDOW_SECONDS: Joi.number().default(900),

  THROTTLE_TTL: Joi.number().default(60),
  THROTTLE_LIMIT: Joi.number().default(120),

  EMAIL_VERIFICATION_TTL: Joi.number().default(86_400),
  PASSWORD_RESET_TTL: Joi.number().default(3600),
  EMAIL_PROVIDER: Joi.string().valid('preview', 'resend').optional(),
  RESEND_API_KEY: Joi.string().optional().allow(''),
  EMAIL_FROM: Joi.string().optional().allow(''),

  PHONE_OTP_TTL_SECONDS: Joi.number().default(600),
  PHONE_OTP_MAX_ATTEMPTS: Joi.number().default(5),
  PHONE_OTP_LOCKOUT_SECONDS: Joi.number().default(900),
  PHONE_OTP_RESEND_COOLDOWN_SECONDS: Joi.number().default(60),
  PHONE_OTP_LENGTH: Joi.number().default(6),
  SMS_PROVIDER: Joi.string().valid('console', 'disabled').optional(),

  STORAGE_DRIVER: Joi.string().valid('local', 'cloudinary').default('local'),
  STORAGE_LOCAL_DIR: Joi.string().default('uploads'),
  STORAGE_PUBLIC_URL: Joi.string().optional(),
  UPLOAD_MAX_FILE_SIZE_MB: Joi.number().default(8),
  UPLOAD_MAX_IMAGES_PER_REQUEST: Joi.number().default(10),

  CLOUDINARY_CLOUD_NAME: Joi.string().optional(),
  CLOUDINARY_API_KEY: Joi.string().optional(),
  CLOUDINARY_API_SECRET: Joi.string().optional(),

  PAYSTACK_SECRET_KEY: Joi.string().when('NODE_ENV', {
    is: 'production',
    then: Joi.string().min(1).required(),
    otherwise: Joi.string().optional(),
  }),
  PAYSTACK_PUBLIC_KEY: Joi.string().optional(),
  FLUTTERWAVE_SECRET_KEY: Joi.string().optional(),
  FLUTTERWAVE_PUBLIC_KEY: Joi.string().optional(),
  FLUTTERWAVE_WEBHOOK_SECRET_HASH: Joi.string().optional(),

  GOOGLE_CLIENT_ID: Joi.string().optional().allow(''),
  GOOGLE_CLIENT_SECRET: Joi.string().optional().allow(''),
  GOOGLE_CALLBACK_URL: Joi.string().optional(),

  FACEBOOK_APP_ID: Joi.string().optional().allow(''),
  FACEBOOK_APP_SECRET: Joi.string().optional().allow(''),
  FACEBOOK_CALLBACK_URL: Joi.string().optional(),
})
  .custom((value, helpers) => {
    if (value.JWT_ACCESS_SECRET === value.JWT_REFRESH_SECRET) {
      return helpers.error('any.custom', {
        message: 'JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different.',
      });
    }

    if (
      value.NODE_ENV === 'production' &&
      (isJwtPlaceholderSecret(value.JWT_ACCESS_SECRET) ||
        isJwtPlaceholderSecret(value.JWT_REFRESH_SECRET))
    ) {
      return helpers.error('any.custom', {
        message:
          'JWT secrets must not use placeholder or example values in production.',
      });
    }

    const emailProvider = resolveEmailProvider(
      value.NODE_ENV,
      value.EMAIL_PROVIDER,
    );

    if (emailProvider === 'resend' && !value.RESEND_API_KEY?.trim()) {
      return helpers.error('any.custom', {
        message:
          'RESEND_API_KEY is required when using the Resend email provider.',
      });
    }

    if (value.NODE_ENV === 'production') {
      if (!value.EMAIL_FROM?.trim()) {
        return helpers.error('any.custom', {
          message: 'EMAIL_FROM is required in production.',
        });
      }

      if (!isValidEmailFrom(value.EMAIL_FROM)) {
        return helpers.error('any.custom', {
          message:
            'EMAIL_FROM must be a valid email address or "Name <email@domain.com>" format.',
        });
      }
    }

    return value;
  })
  .messages({
    'any.custom': '{{#message}}',
    'any.invalid': '{{#label}} is invalid for the current environment.',
  });
