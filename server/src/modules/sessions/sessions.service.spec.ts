import { Test, TestingModule } from '@nestjs/testing';

import { RedisService } from '../../infrastructure/redis/redis.service';
import type { SessionData } from './interfaces/session.interface';
import { SessionsService } from './sessions.service';
import {
  sessionKey,
  sessionTokenKey,
  userSessionsKey,
} from './sessions.constants';

describe('SessionsService — refresh rotation support (Phase 2.2.7.3)', () => {
  let sessionsService: SessionsService;
  let redis: {
    get: jest.Mock;
    getDel: jest.Mock;
    set: jest.Mock;
    ttl: jest.Mock;
    del: jest.Mock;
    sRem: jest.Mock;
    sMembers: jest.Mock;
  };

  const userId = '11111111-1111-1111-1111-111111111111';
  const tokenId = '22222222-2222-2222-2222-222222222222';

  const session: SessionData = {
    userId,
    tokenId,
    createdAt: '2026-01-01T00:00:00.000Z',
    expiresAt: '2026-01-08T00:00:00.000Z',
    lastUsedAt: '2026-01-01T00:00:00.000Z',
    userAgent: 'jest',
    ipAddress: '127.0.0.1',
    rotatedFrom: null,
  };

  beforeEach(async () => {
    redis = {
      get: jest.fn(),
      getDel: jest.fn(),
      set: jest.fn().mockResolvedValue('OK'),
      ttl: jest.fn().mockResolvedValue(3600),
      del: jest.fn().mockResolvedValue(1),
      sRem: jest.fn().mockResolvedValue(1),
      sMembers: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        {
          provide: RedisService,
          useValue: { getClient: () => redis },
        },
      ],
    }).compile();

    sessionsService = module.get(SessionsService);
  });

  it('updates lastUsedAt when a session is touched before rotation', async () => {
    redis.get.mockResolvedValue(JSON.stringify(session));

    await sessionsService.touchSession(tokenId, userId);

    expect(redis.set).toHaveBeenCalledWith(
      sessionKey(userId, tokenId),
      expect.stringContaining('"lastUsedAt"'),
      { EX: 3600 },
    );

    const saved = JSON.parse(
      redis.set.mock.calls[0][1] as string,
    ) as SessionData;

    expect(saved.lastUsedAt).not.toBe(session.lastUsedAt);
    expect(new Date(saved.lastUsedAt).getTime()).toBeGreaterThan(
      new Date(session.lastUsedAt).getTime(),
    );
  });

  it('claims a session atomically for refresh rotation', async () => {
    redis.getDel = jest.fn().mockResolvedValue(userId);
    redis.get.mockResolvedValue(JSON.stringify(session));

    const claimed = await sessionsService.claimSessionForRotation(
      tokenId,
      userId,
    );

    expect(claimed?.tokenId).toBe(tokenId);
    expect(redis.getDel).toHaveBeenCalledWith(sessionTokenKey(tokenId));
    expect(redis.del).toHaveBeenCalledWith(sessionKey(userId, tokenId));
    expect(redis.sRem).toHaveBeenCalledWith(userSessionsKey(userId), tokenId);
  });

  it('allows only one concurrent refresh claim for the same token', async () => {
    redis.getDel = jest
      .fn()
      .mockResolvedValueOnce(userId)
      .mockResolvedValueOnce(null);
    redis.get.mockResolvedValue(JSON.stringify(session));

    const first = await sessionsService.claimSessionForRotation(
      tokenId,
      userId,
    );
    const second = await sessionsService.claimSessionForRotation(
      tokenId,
      userId,
    );

    expect(first).not.toBeNull();
    expect(second).toBeNull();
  });

  it('does not write when the session record is already gone', async () => {
    redis.get.mockResolvedValue(null);

    await sessionsService.touchSession(tokenId, userId);

    expect(redis.set).not.toHaveBeenCalled();
  });

  it('returns null and cleans a stale token index when the session body is missing', async () => {
    redis.get.mockResolvedValueOnce(userId).mockResolvedValueOnce(null);

    const result = await sessionsService.getSession(tokenId);

    expect(result).toBeNull();
    expect(redis.del).toHaveBeenCalled();
    expect(redis.sRem).toHaveBeenCalled();
  });
});

describe('SessionsService — logout & revocation (Phase 2.2.7.4)', () => {
  let sessionsService: SessionsService;
  let redis: {
    get: jest.Mock;
    del: jest.Mock;
    sRem: jest.Mock;
    sMembers: jest.Mock;
  };

  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '99999999-9999-9999-9999-999999999999';
  const tokenId = '22222222-2222-2222-2222-222222222222';

  beforeEach(async () => {
    redis = {
      get: jest.fn(),
      del: jest.fn().mockResolvedValue(1),
      sRem: jest.fn().mockResolvedValue(1),
      sMembers: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        {
          provide: RedisService,
          useValue: { getClient: () => redis },
        },
      ],
    }).compile();

    sessionsService = module.get(SessionsService);
  });

  it('revokeSession removes session, token index, and user membership', async () => {
    redis.get.mockResolvedValue(userId);

    await sessionsService.revokeSession(tokenId, userId);

    expect(redis.del).toHaveBeenCalledWith(sessionKey(userId, tokenId));
    expect(redis.del).toHaveBeenCalledWith(sessionTokenKey(tokenId));
    expect(redis.sRem).toHaveBeenCalledWith(userSessionsKey(userId), tokenId);
  });

  it('revokeSession is idempotent when keys are already gone', async () => {
    redis.get.mockResolvedValue(null);

    await expect(
      sessionsService.revokeSession(tokenId, userId),
    ).resolves.toBeUndefined();

    expect(redis.del).toHaveBeenCalledWith(sessionKey(userId, tokenId));
    expect(redis.del).toHaveBeenCalledWith(sessionTokenKey(tokenId));
    expect(redis.sRem).toHaveBeenCalledWith(userSessionsKey(userId), tokenId);
  });

  it('revokeSession refuses to delete another user session', async () => {
    redis.get.mockResolvedValue(otherUserId);

    await sessionsService.revokeSession(tokenId, userId);

    expect(redis.del).not.toHaveBeenCalled();
    expect(redis.sRem).not.toHaveBeenCalled();
  });

  it('revokeAllSessions removes every key for the user', async () => {
    const tokenIds = [tokenId, '33333333-3333-3333-3333-333333333333'];
    redis.sMembers.mockResolvedValue(tokenIds);

    const count = await sessionsService.revokeAllSessions(userId);

    expect(count).toBe(2);
    expect(redis.del).toHaveBeenCalledWith([
      userSessionsKey(userId),
      sessionKey(userId, tokenIds[0]),
      sessionKey(userId, tokenIds[1]),
      sessionTokenKey(tokenIds[0]),
      sessionTokenKey(tokenIds[1]),
    ]);
  });

  it('revokeAllSessions returns zero without touching Redis when no sessions exist', async () => {
    redis.sMembers.mockResolvedValue([]);

    const count = await sessionsService.revokeAllSessions(userId);

    expect(count).toBe(0);
    expect(redis.del).not.toHaveBeenCalled();
  });
});

describe('SessionsService — session listing (Phase 2.2.7.5)', () => {
  let sessionsService: SessionsService;
  let redis: {
    get: jest.Mock;
    del: jest.Mock;
    sRem: jest.Mock;
    sMembers: jest.Mock;
  };

  const userId = '11111111-1111-1111-1111-111111111111';
  const otherUserId = '99999999-9999-9999-9999-999999999999';
  const currentTokenId = '22222222-2222-2222-2222-222222222222';
  const olderTokenId = '33333333-3333-3333-3333-333333333333';

  beforeEach(async () => {
    redis = {
      get: jest.fn(),
      del: jest.fn().mockResolvedValue(1),
      sRem: jest.fn().mockResolvedValue(1),
      sMembers: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionsService,
        {
          provide: RedisService,
          useValue: { getClient: () => redis },
        },
      ],
    }).compile();

    sessionsService = module.get(SessionsService);
  });

  it('lists only sessions belonging to the requested user', async () => {
    redis.sMembers.mockResolvedValue([currentTokenId]);
    redis.get.mockResolvedValue(
      JSON.stringify({
        userId,
        tokenId: currentTokenId,
        createdAt: '2026-01-01T00:00:00.000Z',
        expiresAt: '2026-01-08T00:00:00.000Z',
        lastUsedAt: '2026-01-04T00:00:00.000Z',
        userAgent: 'jest',
        ipAddress: '127.0.0.1',
        rotatedFrom: null,
      }),
    );

    const sessions = await sessionsService.listSessions(userId, currentTokenId);

    expect(sessions).toHaveLength(1);
    expect(sessions[0].tokenId).toBe(currentTokenId);
    expect(sessions[0].isCurrent).toBe(true);
    expect(sessions[0]).not.toHaveProperty('userId');
  });

  it('marks isCurrent false when no current session id is available', async () => {
    redis.sMembers.mockResolvedValue([currentTokenId]);
    redis.get.mockResolvedValue(
      JSON.stringify({
        userId,
        tokenId: currentTokenId,
        createdAt: '2026-01-01T00:00:00.000Z',
        expiresAt: '2026-01-08T00:00:00.000Z',
        lastUsedAt: '2026-01-04T00:00:00.000Z',
        userAgent: 'jest',
        ipAddress: '127.0.0.1',
        rotatedFrom: null,
      }),
    );

    const sessions = await sessionsService.listSessions(userId);

    expect(sessions[0].isCurrent).toBe(false);
  });

  it('cleans stale session references when the session body is missing', async () => {
    redis.sMembers.mockResolvedValue([currentTokenId]);
    redis.get.mockResolvedValue(null);

    const sessions = await sessionsService.listSessions(userId);

    expect(sessions).toEqual([]);
    expect(redis.del).toHaveBeenCalledWith(sessionTokenKey(currentTokenId));
    expect(redis.sRem).toHaveBeenCalledWith(
      userSessionsKey(userId),
      currentTokenId,
    );
  });

  it('skips malformed session records without throwing', async () => {
    redis.sMembers.mockResolvedValue([currentTokenId]);
    redis.get.mockResolvedValue('{not-json');

    const sessions = await sessionsService.listSessions(userId);

    expect(sessions).toEqual([]);
    expect(redis.del).toHaveBeenCalledWith(sessionTokenKey(currentTokenId));
  });

  it('drops sessions that belong to another user and cleans stale references', async () => {
    redis.sMembers.mockResolvedValue([currentTokenId]);
    redis.get.mockResolvedValue(
      JSON.stringify({
        userId: otherUserId,
        tokenId: currentTokenId,
        createdAt: '2026-01-01T00:00:00.000Z',
        expiresAt: '2026-01-08T00:00:00.000Z',
        lastUsedAt: '2026-01-04T00:00:00.000Z',
        userAgent: 'jest',
        ipAddress: '127.0.0.1',
        rotatedFrom: null,
      }),
    );

    const sessions = await sessionsService.listSessions(userId);

    expect(sessions).toEqual([]);
    expect(redis.del).toHaveBeenCalledWith(sessionTokenKey(currentTokenId));
  });

  it('orders sessions by lastUsedAt descending', async () => {
    redis.sMembers.mockResolvedValue([olderTokenId, currentTokenId]);
    redis.get.mockImplementation((key: string) => {
      if (key === sessionKey(userId, currentTokenId)) {
        return Promise.resolve(
          JSON.stringify({
            userId,
            tokenId: currentTokenId,
            createdAt: '2026-01-02T00:00:00.000Z',
            expiresAt: '2026-01-08T00:00:00.000Z',
            lastUsedAt: '2026-01-05T00:00:00.000Z',
            userAgent: 'jest',
            ipAddress: '127.0.0.1',
            rotatedFrom: null,
          }),
        );
      }

      return Promise.resolve(
        JSON.stringify({
          userId,
          tokenId: olderTokenId,
          createdAt: '2026-01-01T00:00:00.000Z',
          expiresAt: '2026-01-08T00:00:00.000Z',
          lastUsedAt: '2026-01-03T00:00:00.000Z',
          userAgent: 'jest',
          ipAddress: '127.0.0.1',
          rotatedFrom: null,
        }),
      );
    });

    const sessions = await sessionsService.listSessions(userId);

    expect(sessions.map((session) => session.tokenId)).toEqual([
      currentTokenId,
      olderTokenId,
    ]);
  });
});
