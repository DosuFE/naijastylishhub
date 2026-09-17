import type { SessionData } from '../interfaces/session.interface';
import type { SessionSummary } from '../interfaces/session.interface';

export const MAX_USER_AGENT_LENGTH = 512;

const CONTROL_CHAR_PATTERN = /[\x00-\x1F\x7F]/g;

const IPV4_PATTERN =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d{1,2})\.){3}(?:25[0-5]|2[0-4]\d|1?\d{1,2})$/;

const IPV6_PATTERN =
  /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|(::1)|(::ffff:\d{1,3}(?:\.\d{1,3}){3})|(([0-9a-fA-F]{1,4}:){1,7}:)|(:((:[0-9a-fA-F]{1,4}){1,7}))|fe80:[0-9a-fA-F:]+|%?[0-9a-fA-F:.]+)$/;

export function sanitizeUserAgent(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const cleaned = value.replace(CONTROL_CHAR_PATTERN, '').trim();

  if (!cleaned) {
    return null;
  }

  return cleaned.slice(0, MAX_USER_AGENT_LENGTH);
}

export function sanitizeIpAddress(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const cleaned = value.trim();

  if (!cleaned) {
    return null;
  }

  if (IPV4_PATTERN.test(cleaned) || IPV6_PATTERN.test(cleaned)) {
    return cleaned;
  }

  return null;
}

export function sanitizeSessionContext(context: {
  userAgent?: string | null;
  ipAddress?: string | null;
}): { userAgent: string | null; ipAddress: string | null } {
  return {
    userAgent: sanitizeUserAgent(context.userAgent),
    ipAddress: sanitizeIpAddress(context.ipAddress),
  };
}

function safeIsoTimestamp(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }

  const parsed = Date.parse(value);

  if (Number.isNaN(parsed)) {
    return null;
  }

  return value;
}

export function toSessionSummary(
  session: SessionData,
  tokenId: string,
  currentTokenId?: string,
): SessionSummary {
  return {
    tokenId,
    createdAt: safeIsoTimestamp(session.createdAt),
    expiresAt: safeIsoTimestamp(session.expiresAt),
    lastUsedAt: safeIsoTimestamp(session.lastUsedAt),
    userAgent: sanitizeUserAgent(session.userAgent),
    ipAddress: sanitizeIpAddress(session.ipAddress),
    rotatedFrom:
      typeof session.rotatedFrom === 'string' && session.rotatedFrom.trim()
        ? session.rotatedFrom
        : null,
    isCurrent: Boolean(currentTokenId && tokenId === currentTokenId),
  };
}

export function compareSessionsByRecency(
  left: SessionSummary,
  right: SessionSummary,
): number {
  const leftUsed = Date.parse(left.lastUsedAt ?? '') || 0;
  const rightUsed = Date.parse(right.lastUsedAt ?? '') || 0;

  if (leftUsed !== rightUsed) {
    return rightUsed - leftUsed;
  }

  const leftCreated = Date.parse(left.createdAt ?? '') || 0;
  const rightCreated = Date.parse(right.createdAt ?? '') || 0;

  return rightCreated - leftCreated;
}
