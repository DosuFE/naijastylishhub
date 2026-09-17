import type { ProcessedImage } from './storage.types';

export interface PutResult {
  url: string;
  publicId: string;
}

/**
 * Persistence for binary assets.
 *
 * Kept deliberately narrow — put and remove — so swapping local disk for
 * Cloudinary or S3 never reaches into the modules that call it.
 */
export abstract class StorageProvider {
  /**
   * @param folder Logical grouping, e.g. `products/<designerId>`.
   */
  abstract put(image: ProcessedImage, folder: string): Promise<PutResult>;

  /** Must resolve quietly when the asset is already gone. */
  abstract remove(publicId: string): Promise<void>;
}
