import { randomBytes } from 'crypto';
import { mkdir, unlink, writeFile } from 'fs/promises';
import { dirname, join, normalize, resolve, sep } from 'path';

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { StorageProvider, type PutResult } from './storage.provider';
import type { ProcessedImage } from './storage.types';

/**
 * Writes assets to the local filesystem.
 *
 * Intended for development and self-hosted deployments. `publicId` is the
 * path relative to the storage root, which is what makes deletion possible
 * without a database lookup.
 */
@Injectable()
export class LocalStorageProvider extends StorageProvider {
  private readonly logger = new Logger(LocalStorageProvider.name);
  private readonly root: string;
  private readonly publicUrl: string;

  constructor(config: ConfigService) {
    super();
    this.root = resolve(config.get<string>('storage.localDir', 'uploads'));
    this.publicUrl = config
      .get<string>('storage.publicUrl', '')
      .replace(/\/+$/, '');
  }

  async put(image: ProcessedImage, folder: string): Promise<PutResult> {
    const publicId = `${this.sanitiseFolder(folder)}/${Date.now()}-${randomBytes(
      8,
    ).toString('hex')}.${image.extension}`;

    const destination = this.toAbsolutePath(publicId);

    await mkdir(dirname(destination), { recursive: true });
    await writeFile(destination, image.buffer);

    return { url: `${this.publicUrl}/${publicId}`, publicId };
  }

  async remove(publicId: string): Promise<void> {
    try {
      await unlink(this.toAbsolutePath(publicId));
    } catch (error) {
      // Deletion is best-effort: a missing file is the desired end state, and
      // a storage failure must never block the database write that follows.
      const code = (error as NodeJS.ErrnoException).code;

      if (code !== 'ENOENT') {
        this.logger.warn(`Could not remove ${publicId}: ${code ?? 'unknown'}`);
      }
    }
  }

  private sanitiseFolder(folder: string): string {
    return (
      folder
        .split('/')
        .map((segment) => segment.replace(/[^a-zA-Z0-9._-]/g, ''))
        .filter(Boolean)
        .join('/') || 'misc'
    );
  }

  /**
   * Resolves a `publicId` under the storage root, rejecting anything that
   * escapes it. `publicId` reaches the delete endpoint from the client, so it
   * is treated as hostile input.
   */
  private toAbsolutePath(publicId: string): string {
    const absolute = resolve(join(this.root, normalize(publicId)));

    if (absolute !== this.root && !absolute.startsWith(this.root + sep)) {
      throw new Error('Resolved storage path escapes the storage root');
    }

    return absolute;
  }
}
