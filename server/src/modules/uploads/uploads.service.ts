import { Injectable, Logger, PayloadTooLargeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { StorageProvider } from '../../infrastructure/storage/storage.provider';
import type { StoredImage } from '../../infrastructure/storage/storage.types';
import { ImageProcessor } from './image-processor.service';
import { assertUserUploadOwnership } from './utils/upload-ownership.util';

/** The subset of a multipart file this service needs. */
export interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  size: number;
}

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);
  private readonly maxPerRequest: number;

  constructor(
    private readonly processor: ImageProcessor,
    private readonly storage: StorageProvider,
    private readonly config: ConfigService,
  ) {
    this.maxPerRequest = config.get<number>('storage.image.maxPerRequest', 10);
  }

  async uploadImage(file: UploadedFile, folder: string): Promise<StoredImage> {
    const processed = await this.processor.process(
      file.buffer,
      file.originalname,
    );
    const { url, publicId } = await this.storage.put(processed, folder);

    return {
      url,
      publicId,
      width: processed.width,
      height: processed.height,
      bytes: processed.bytes,
      blurDataUrl: processed.blurDataUrl,
    };
  }

  /**
   * Uploads a batch, treating the batch as all-or-nothing.
   *
   * Storage is not transactional, so a failure part-way through would
   * otherwise leave orphaned blobs that nothing references and no cleanup job
   * knows about. Anything already written is removed before rethrowing.
   */
  async uploadImages(
    files: UploadedFile[],
    folder: string,
  ): Promise<StoredImage[]> {
    if (files.length > this.maxPerRequest) {
      throw new PayloadTooLargeException(
        `Upload at most ${this.maxPerRequest} images per request`,
      );
    }

    const uploaded: StoredImage[] = [];

    try {
      for (const file of files) {
        uploaded.push(await this.uploadImage(file, folder));
      }
    } catch (error) {
      await this.discard(uploaded.map((image) => image.publicId));
      throw error;
    }

    return uploaded;
  }

  /**
   * Removes assets without failing the caller.
   *
   * Used to compensate for a database write that rolled back after the bytes
   * were already stored. The database is the source of truth, so a blob that
   * outlives its row is waste rather than corruption, and must not turn a
   * successful request into a failed one.
   */
  async discard(publicIds: string[]): Promise<void> {
    await Promise.all(
      publicIds.map(async (publicId) => {
        try {
          await this.storage.remove(publicId);
        } catch (error) {
          this.logger.warn(
            `Orphaned asset ${publicId}: ${
              error instanceof Error ? error.message : 'unknown error'
            }`,
          );
        }
      }),
    );
  }

  async removeOwned(userId: string, publicId: string): Promise<void> {
    assertUserUploadOwnership(publicId, userId);
    await this.storage.remove(publicId);
  }

  /** Builds the public URL for a stored `publicId`. */
  resolvePublicUrl(publicId: string): string {
    const base = this.config
      .get<string>('storage.publicUrl', '')
      .replace(/\/+$/, '');

    return base ? `${base}/${publicId}` : `/${publicId}`;
  }

  /**
   * Best-effort removal of a previously owned avatar blob. Failures are logged
   * and must not fail the caller after the profile row was already updated.
   */
  async tryRemoveOwned(userId: string, publicId: string): Promise<void> {
    try {
      await this.removeOwned(userId, publicId);
    } catch (error) {
      this.logger.warn(
        `Could not remove owned asset ${publicId}: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
    }
  }
}
