/**
 * Single source of truth for every Redis key the platform writes.
 *
 * Keys are namespaced by domain so that a `SCAN` or a targeted flush can
 * always be scoped without touching unrelated data.
 */
export const CacheKeys = {
  // ---------- Auth / sessions ----------
  session: (tokenId: string) => `auth:session:${tokenId}`,
  userSessions: (userId: string) => `auth:user-sessions:${userId}`,
  revokedToken: (tokenId: string) => `auth:revoked:${tokenId}`,
  emailVerification: (token: string) => `auth:verify-email:${token}`,
  passwordReset: (token: string) => `auth:reset-password:${token}`,
  otp: (userId: string) => `auth:otp:${userId}`,
  loginAttempts: (email: string) => `auth:login-attempts:${email}`,
  loginLockout: (email: string) => `auth:login-lockout:${email}`,

  // ---------- Catalog ----------
  product: (id: string) => `catalog:product:${id}`,
  productBySlug: (slug: string) => `catalog:product:slug:${slug}`,
  featuredProducts: 'catalog:products:featured',
  productList: (fingerprint: string) => `catalog:products:list:${fingerprint}`,
  productListVersion: 'catalog:products:list:version',
  productListAtVersion: (version: number | string, fingerprint: string) =>
    `catalog:products:list:v${version}:${fingerprint}`,
  allCategories: 'catalog:categories:all',
  categoryTree: 'catalog:categories:tree',
  allBrands: 'catalog:brands:all',

  // ---------- Commerce ----------
  cart: (userId: string) => `commerce:cart:${userId}`,
  cartSession: (sessionId: string) => `commerce:cart:session:${sessionId}`,
  wishlist: (userId: string) => `commerce:wishlist:${userId}`,

  // ---------- Payments ----------
  paymentIdempotency: (reference: string) => `payment:idempotency:${reference}`,
  checkoutIdempotency: (userId: string, idempotencyKey: string) =>
    `checkout:idempotency:${userId}:${idempotencyKey}`,
  webhookReceipt: (provider: string, eventId: string) =>
    `payment:webhook:${provider}:${eventId}`,

  // ---------- AI support ----------
  aiConversation: (conversationId: string) =>
    `ai:conversation:${conversationId}`,

  // ---------- Rate limiting ----------
  rateLimit: (scope: string, identifier: string) =>
    `ratelimit:${scope}:${identifier}`,
} as const;

/** Default TTLs in seconds, tuned per the caching strategy in the architecture doc. */
export const CacheTtl = {
  CATEGORIES: 60 * 60 * 24,
  BRANDS: 60 * 60 * 12,
  PRODUCT: 60 * 10,
  PRODUCT_LIST: 60 * 5,
  FEATURED_PRODUCTS: 60 * 15,
  CART: 60 * 30,
  CHECKOUT_IDEMPOTENCY: 60 * 60 * 24,
  WEBHOOK_RECEIPT: 60 * 60 * 24 * 7,
  WISHLIST: 60 * 30,
  PROFILE: 60 * 5,
  AI_CONVERSATION: 60 * 60,
} as const;
