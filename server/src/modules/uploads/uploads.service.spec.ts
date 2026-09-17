import {
  BadRequestException,
  ForbiddenException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { StorageProvider } from '../../infrastructure/storage/storage.provider';
import { ImageProcessor } from './image-processor.service';
import { UploadsService } from './uploads.service';

describe('UploadsService', () => {
  let service: UploadsService;
  let storage: jest.Mocked<Pick<StorageProvider, 'put' | 'remove'>>;

  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '22222222-2222-2222-2222-222222222222';
  const ownPublicId = `users/${userId}/1723890000-ab12cd34.webp`;

  beforeEach(async () => {
    storage = {
      put: jest.fn().mockResolvedValue({
        url: 'http://localhost/uploads/test.webp',
        publicId: ownPublicId,
      }),
      remove: jest.fn().mockResolvedValue(undefined),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UploadsService,
        {
          provide: ImageProcessor,
          useValue: {
            process: jest.fn().mockResolvedValue({
              buffer: Buffer.from('image'),
              extension: 'webp',
              width: 100,
              height: 100,
              bytes: 4,
              blurDataUrl: 'data:image/webp;base64,abc',
            }),
          },
        },
        { provide: StorageProvider, useValue: storage },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              if (key === 'storage.image.maxPerRequest') {
                return 10;
              }

              if (key === 'storage.publicUrl') {
                return 'http://localhost/uploads';
              }

              return defaultValue;
            }),
          },
        },
      ],
    }).compile();

    service = module.get(UploadsService);
  });

  describe('removeOwned', () => {
    it('deletes the asset when the publicId belongs to the authenticated user', async () => {
      await service.removeOwned(userId, ownPublicId);

      expect(storage.remove).toHaveBeenCalledWith(ownPublicId);
    });

    it('rejects deletion of another user asset with 403', async () => {
      const foreignPublicId = `users/${otherUserId}/1723890000-ab12cd34.webp`;

      await expect(
        service.removeOwned(userId, foreignPublicId),
      ).rejects.toThrow(
        new ForbiddenException(
          'You do not have permission to delete this asset',
        ),
      );

      expect(storage.remove).not.toHaveBeenCalled();
    });

    it('rejects paths outside the user upload namespace with 400', async () => {
      await expect(
        service.removeOwned(userId, 'products/designer-id/file.webp'),
      ).rejects.toThrow(BadRequestException);

      expect(storage.remove).not.toHaveBeenCalled();
    });

    it('rejects traversal attempts before storage is contacted', async () => {
      await expect(
        service.removeOwned(
          userId,
          `users/${userId}/../${otherUserId}/file.webp`,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(storage.remove).not.toHaveBeenCalled();
    });
  });

  describe('uploadImage', () => {
    it('still uploads into the caller folder unchanged', async () => {
      const result = await service.uploadImage(
        { originalname: 'photo.jpg', buffer: Buffer.from('x'), size: 1 },
        `users/${userId}`,
      );

      expect(storage.put).toHaveBeenCalledWith(
        expect.objectContaining({ extension: 'webp' }),
        `users/${userId}`,
      );
      expect(result.publicId).toBe(ownPublicId);
    });
  });

  describe('uploadImages', () => {
    it('still enforces the batch size limit', async () => {
      const files = Array.from({ length: 11 }, (_, index) => ({
        originalname: `photo-${index}.jpg`,
        buffer: Buffer.from('x'),
        size: 1,
      }));

      await expect(
        service.uploadImages(files, `users/${userId}`),
      ).rejects.toThrow(PayloadTooLargeException);
    });
  });

  describe('discard', () => {
    it('removes assets without an ownership check for internal cleanup', async () => {
      await service.discard([ownPublicId, `users/${otherUserId}/other.webp`]);

      expect(storage.remove).toHaveBeenCalledTimes(2);
    });
  });

  describe('resolvePublicUrl', () => {
    it('builds a public URL from a storage publicId', () => {
      expect(service.resolvePublicUrl(ownPublicId)).toBe(
        `http://localhost/uploads/${ownPublicId}`,
      );
    });
  });

  describe('tryRemoveOwned', () => {
    it('swallows storage failures after a successful profile bind', async () => {
      storage.remove.mockRejectedValueOnce(new Error('disk busy'));

      await expect(
        service.tryRemoveOwned(userId, ownPublicId),
      ).resolves.toBeUndefined();
    });
  });
});
