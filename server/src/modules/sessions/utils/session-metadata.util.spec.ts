import {
  compareSessionsByRecency,
  sanitizeIpAddress,
  sanitizeSessionContext,
  sanitizeUserAgent,
  toSessionSummary,
} from './session-metadata.util';
import type { SessionData } from '../interfaces/session.interface';

describe('session-metadata.util (Phase 2.2.7.5)', () => {
  const session: SessionData = {
    userId: '11111111-1111-1111-1111-111111111111',
    tokenId: '22222222-2222-2222-2222-222222222222',
    createdAt: '2026-01-01T00:00:00.000Z',
    expiresAt: '2026-01-08T00:00:00.000Z',
    lastUsedAt: '2026-01-03T00:00:00.000Z',
    userAgent: 'Mozilla/5.0',
    ipAddress: '203.0.113.45',
    rotatedFrom: '33333333-3333-3333-3333-333333333333',
  };

  it('truncates and strips control characters from user agents', () => {
    expect(sanitizeUserAgent(' Chrome\t\n')).toBe('Chrome');
    expect(sanitizeUserAgent('a'.repeat(600))?.length).toBe(512);
    expect(sanitizeUserAgent(null)).toBeNull();
  });

  it('accepts valid IP addresses and rejects malformed values', () => {
    expect(sanitizeIpAddress('203.0.113.45')).toBe('203.0.113.45');
    expect(sanitizeIpAddress('::1')).toBe('::1');
    expect(sanitizeIpAddress('not-an-ip')).toBeNull();
  });

  it('sanitizes session context safely', () => {
    expect(
      sanitizeSessionContext({
        userAgent: ' Safari ',
        ipAddress: 'bad-ip',
      }),
    ).toEqual({
      userAgent: 'Safari',
      ipAddress: null,
    });
  });

  it('maps session records to safe summaries without credentials', () => {
    const summary = toSessionSummary(session, session.tokenId, session.tokenId);

    expect(summary).toEqual({
      tokenId: session.tokenId,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      lastUsedAt: session.lastUsedAt,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      rotatedFrom: session.rotatedFrom,
      isCurrent: true,
    });
    expect(summary).not.toHaveProperty('userId');
    expect(summary).not.toHaveProperty('refreshToken');
    expect(summary).not.toHaveProperty('accessToken');
  });

  it('handles missing metadata without throwing', () => {
    const summary = toSessionSummary(
      {
        ...session,
        createdAt: 'invalid-date',
        userAgent: null,
        ipAddress: undefined as unknown as null,
        rotatedFrom: '',
      },
      session.tokenId,
    );

    expect(summary.createdAt).toBeNull();
    expect(summary.userAgent).toBeNull();
    expect(summary.ipAddress).toBeNull();
    expect(summary.rotatedFrom).toBeNull();
    expect(summary.isCurrent).toBe(false);
  });

  it('sorts sessions by lastUsedAt desc then createdAt desc', () => {
    const older = toSessionSummary(
      {
        ...session,
        tokenId: '11111111-1111-1111-1111-111111111111',
        createdAt: '2026-01-01T00:00:00.000Z',
        lastUsedAt: '2026-01-02T00:00:00.000Z',
      },
      '11111111-1111-1111-1111-111111111111',
    );
    const newer = toSessionSummary(
      {
        ...session,
        tokenId: '22222222-2222-2222-2222-222222222222',
        createdAt: '2026-01-03T00:00:00.000Z',
        lastUsedAt: '2026-01-04T00:00:00.000Z',
      },
      '22222222-2222-2222-2222-222222222222',
    );

    expect(compareSessionsByRecency(newer, older)).toBeLessThan(0);
    expect([older, newer].sort(compareSessionsByRecency)[0].tokenId).toBe(
      newer.tokenId,
    );
  });
});
