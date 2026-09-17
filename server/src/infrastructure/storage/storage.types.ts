/** A processed image, ready to be persisted. */
export interface ProcessedImage {
  buffer: Buffer;
  width: number;
  height: number;
  bytes: number;
  extension: string;
  contentType: string;
  /** Tiny inline base64 preview so Next.js can render a blur placeholder. */
  blurDataUrl: string;
}

/** An image that has been written to storage. */
export interface StoredImage {
  url: string;
  /** Provider handle, required to delete the asset later. */
  publicId: string;
  width: number;
  height: number;
  bytes: number;
  blurDataUrl: string;
}
