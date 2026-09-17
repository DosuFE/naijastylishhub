import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';

import type { ProcessedImage } from '../../infrastructure/storage/storage.types';

/**
 * Validates and normalises uploaded imagery before it reaches storage.
 *
 * Validation is done on the decoded bytes rather than the multipart headers:
 * a client controls `Content-Type` and the filename, so neither can be
 * trusted to prove a payload is really an image.
 */
@Injectable()
export class ImageProcessor {
  private readonly allowedFormats: Set<string>;
  private readonly maxBytes: number;
  private readonly maxDimension: number;
  private readonly quality: number;

  constructor(config: ConfigService) {
    const mimeTypes = config.get<string[]>(
      'storage.image.allowedMimeTypes',
      [],
    );

    this.allowedFormats = new Set(
      mimeTypes.map((mime) => mime.replace('image/', '')),
    );
    // sharp reports JPEG as `jpeg`; accept the alias so `.jpg` files pass.
    if (this.allowedFormats.has('jpeg')) {
      this.allowedFormats.add('jpg');
    }

    this.maxBytes = config.get<number>('storage.image.maxFileSizeBytes', 0);
    this.maxDimension = config.get<number>('storage.image.maxDimension', 2000);
    this.quality = config.get<number>('storage.image.outputQuality', 82);
  }

  async process(buffer: Buffer, originalName: string): Promise<ProcessedImage> {
    if (buffer.length === 0) {
      throw new UnprocessableEntityException(`${originalName} is empty`);
    }

    if (this.maxBytes > 0 && buffer.length > this.maxBytes) {
      throw new UnprocessableEntityException(
        `${originalName} exceeds the ${Math.round(
          this.maxBytes / 1024 / 1024,
        )}MB limit`,
      );
    }

    const metadata = await this.readMetadata(buffer, originalName);

    if (!metadata.format || !this.allowedFormats.has(metadata.format)) {
      throw new UnprocessableEntityException(
        `${originalName} is not an accepted image format (${[
          ...this.allowedFormats,
        ].join(', ')})`,
      );
    }

    // `withoutEnlargement` keeps small images untouched rather than upscaling
    // them into blur. `rotate()` bakes in EXIF orientation, which is otherwise
    // lost when the metadata is stripped.
    const pipeline = sharp(buffer)
      .rotate()
      .resize({
        width: this.maxDimension,
        height: this.maxDimension,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: this.quality });

    const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });

    return {
      buffer: data,
      width: info.width,
      height: info.height,
      bytes: data.length,
      extension: 'webp',
      contentType: 'image/webp',
      blurDataUrl: await this.buildBlurPlaceholder(buffer),
    };
  }

  private async readMetadata(buffer: Buffer, originalName: string) {
    try {
      return await sharp(buffer).metadata();
    } catch {
      throw new UnprocessableEntityException(
        `${originalName} could not be read as an image`,
      );
    }
  }

  /**
   * A 16px-wide WebP inlined as a data URL. Small enough to ship inside the
   * listing payload, which avoids a second round trip for the placeholder.
   */
  private async buildBlurPlaceholder(buffer: Buffer): Promise<string> {
    const preview = await sharp(buffer)
      .rotate()
      .resize(16, 16, { fit: 'inside' })
      .webp({ quality: 40 })
      .toBuffer();

    return `data:image/webp;base64,${preview.toString('base64')}`;
  }
}
