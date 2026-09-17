import { Global, Module } from '@nestjs/common';

import { LocalStorageProvider } from './local-storage.provider';
import { StorageProvider } from './storage.provider';

/**
 * Binds the abstract `StorageProvider` to a concrete driver.
 *
 * Only this file changes when object storage replaces local disk — add the
 * Cloudinary provider and switch on `storage.driver` in the factory.
 */
@Global()
@Module({
  providers: [{ provide: StorageProvider, useClass: LocalStorageProvider }],
  exports: [StorageProvider],
})
export class StorageModule {}
