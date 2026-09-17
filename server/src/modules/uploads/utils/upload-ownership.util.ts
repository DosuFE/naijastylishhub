import { BadRequestException, ForbiddenException } from '@nestjs/common';

/** Matches `users/{uuid}/...` paths produced by generic user uploads. */
export const USER_UPLOAD_PUBLIC_ID =
  /^users\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/.+$/i;

function rejectUnsafePublicIdSegments(publicId: string): void {
  if (publicId.startsWith('/') || publicId.includes('\\')) {
    throw new BadRequestException(
      'publicId must refer to an asset in your upload folder',
    );
  }

  for (const segment of publicId.split('/')) {
    if (segment === '.' || segment === '..') {
      throw new BadRequestException(
        'publicId must refer to an asset in your upload folder',
      );
    }
  }
}

/**
 * Ensures a storage `publicId` belongs to the authenticated user.
 * The JWT user id is the only trusted identity — never compare against
 * client-supplied ids outside the path being validated.
 */
export function assertUserUploadOwnership(
  publicId: string,
  userId: string,
): void {
  const trimmed = publicId.trim();
  rejectUnsafePublicIdSegments(trimmed);

  const match = USER_UPLOAD_PUBLIC_ID.exec(trimmed);

  if (!match) {
    throw new BadRequestException(
      'publicId must refer to an asset in your upload folder',
    );
  }

  if (match[1].toLowerCase() !== userId.toLowerCase()) {
    throw new ForbiddenException(
      'You do not have permission to delete this asset',
    );
  }
}

/**
 * Returns the storage `publicId` when `avatarUrl` refers to an owned user
 * upload. External provider avatars (OAuth URLs) return null.
 */
export function extractOwnedUserUploadPublicId(
  avatarUrl: string | null,
  userId: string,
): string | null {
  if (!avatarUrl?.trim()) {
    return null;
  }

  const trimmed = avatarUrl.trim();

  if (USER_UPLOAD_PUBLIC_ID.test(trimmed)) {
    try {
      assertUserUploadOwnership(trimmed, userId);

      return trimmed;
    } catch {
      return null;
    }
  }

  const usersIndex = trimmed.toLowerCase().lastIndexOf('users/');

  if (usersIndex === -1) {
    return null;
  }

  const candidate = trimmed.slice(usersIndex).split('?')[0].split('#')[0];

  try {
    assertUserUploadOwnership(candidate, userId);

    return candidate;
  } catch {
    return null;
  }
}
