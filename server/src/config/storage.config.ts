import { registerAs } from '@nestjs/config';

/**
 * Where uploaded media is persisted, and what the API will accept.
 *
 * The driver is configuration rather than code so the same build runs against
 * local disk in development and object storage in production.
 */
export default registerAs('storage', () => ({
  driver: process.env.STORAGE_DRIVER ?? 'local',

  /** Directory served statically when the local driver is active. */
  localDir: process.env.STORAGE_LOCAL_DIR ?? 'uploads',

  /** Absolute base the stored path is appended to when building a URL. */
  publicUrl:
    process.env.STORAGE_PUBLIC_URL ??
    `http://localhost:${process.env.PORT ?? 5000}/uploads`,

  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },

  image: {
    maxFileSizeBytes:
      Number(process.env.UPLOAD_MAX_FILE_SIZE_MB ?? 8) * 1024 * 1024,

    /**
     * Checked against the bytes themselves, not the client-supplied mime type.
     * A `Content-Type` header is trivially forged.
     */
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],

    /** Hard ceiling per request, independent of the seller's plan allowance. */
    maxPerRequest: Number(process.env.UPLOAD_MAX_IMAGES_PER_REQUEST ?? 10),

    /** Longest edge after normalisation; fashion photography rarely needs more. */
    maxDimension: 2000,

    /** Listing images are re-encoded to one format so the CDN cache stays warm. */
    outputFormat: 'webp' as const,
    outputQuality: 82,
  },
}));
