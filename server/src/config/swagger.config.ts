import { DocumentBuilder } from '@nestjs/swagger';

export const SWAGGER_PATH = 'api/docs';

export const ACCESS_TOKEN_SECURITY_SCHEME = 'access-token';

export const buildSwaggerConfig = () =>
  new DocumentBuilder()
    .setTitle('NaijaStyleHub API')
    .setDescription(
      'REST API for NaijaStyleHub — a Nigerian fashion e-commerce marketplace.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Short-lived JWT access token',
      },
      ACCESS_TOKEN_SECURITY_SCHEME,
    )
    .addTag('Health', 'Liveness and dependency checks')
    .addTag('Authentication', 'Registration, login, refresh rotation, logout')
    .addTag('Users', 'Customer profile and addresses')
    .addTag('Categories', 'Fashion category tree')
    .addTag('Brands', 'Brands and labels')
    .addTag('Products', 'Catalog, variants and media')
    .addTag('Search', 'Catalog search and filtering')
    .addTag('Cart', 'Shopping cart')
    .addTag('Wishlist', 'Saved products')
    .addTag('Orders', 'Checkout and order lifecycle')
    .addTag('Payments', 'Paystack / Flutterwave integration')
    .addTag('Reviews', 'Verified purchase reviews')
    .addTag('Complaints', 'Customer support tickets')
    .addTag('Notifications', 'Email, SMS and in-app notifications')
    .addTag('Uploads', 'Media upload and transformation')
    .addTag('Designers', 'Designer / vendor storefronts')
    .addTag('AI', 'AI customer support')
    .addTag('Admin', 'Administrative operations')
    .build();
