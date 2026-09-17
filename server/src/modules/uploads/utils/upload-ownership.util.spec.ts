import { BadRequestException, ForbiddenException } from '@nestjs/common';

import {
  assertUserUploadOwnership,
  extractOwnedUserUploadPublicId,
} from './upload-ownership.util';

describe('assertUserUploadOwnership', () => {
  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '22222222-2222-2222-2222-222222222222';

  it('allows a publicId under the authenticated user folder', () => {
    expect(() =>
      assertUserUploadOwnership(
        `users/${userId}/1723890000-ab12cd34.webp`,
        userId,
      ),
    ).not.toThrow();
  });

  it('rejects another user folder with 403', () => {
    expect(() =>
      assertUserUploadOwnership(
        `users/${otherUserId}/1723890000-ab12cd34.webp`,
        userId,
      ),
    ).toThrow(
      new ForbiddenException('You do not have permission to delete this asset'),
    );
  });

  it('rejects paths outside the users/{id}/ namespace with 400', () => {
    expect(() =>
      assertUserUploadOwnership('products/designer-id/file.webp', userId),
    ).toThrow(
      new BadRequestException(
        'publicId must refer to an asset in your upload folder',
      ),
    );
  });

  it('rejects a users prefix without a nested file segment', () => {
    expect(() => assertUserUploadOwnership(`users/${userId}`, userId)).toThrow(
      BadRequestException,
    );
  });

  it('rejects dot-segment traversal attempts with 400', () => {
    expect(() =>
      assertUserUploadOwnership(
        `users/${userId}/../${otherUserId}/x.webp`,
        userId,
      ),
    ).toThrow(BadRequestException);
  });

  it('does not allow spoofing ownership via case-only differences in uuid', () => {
    const upperUserId = userId.toUpperCase();

    expect(() =>
      assertUserUploadOwnership(`users/${upperUserId}/file.webp`, userId),
    ).not.toThrow();
  });
});

describe('extractOwnedUserUploadPublicId', () => {
  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '22222222-2222-2222-2222-222222222222';

  it('extracts a publicId from a stored avatar URL', () => {
    expect(
      extractOwnedUserUploadPublicId(
        `http://localhost:5000/uploads/users/${userId}/1723890000-ab12cd34.webp`,
        userId,
      ),
    ).toBe(`users/${userId}/1723890000-ab12cd34.webp`);
  });

  it('returns null for external OAuth avatar URLs', () => {
    expect(
      extractOwnedUserUploadPublicId(
        'https://lh3.googleusercontent.com/a/photo.jpg',
        userId,
      ),
    ).toBeNull();
  });

  it('returns null for another user upload URL', () => {
    expect(
      extractOwnedUserUploadPublicId(
        `http://localhost/uploads/users/${otherUserId}/file.webp`,
        userId,
      ),
    ).toBeNull();
  });
});
