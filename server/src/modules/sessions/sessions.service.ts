import { Injectable, Logger } from '@nestjs/common';

import { RedisService } from '../../infrastructure/redis/redis.service';

import {
  CreateSessionData,
  SessionData,
  SessionSummary,
} from './interfaces/session.interface';

import {
  sessionKey,
  sessionTokenKey,
  userSessionsKey,
} from './sessions.constants';
import {
  compareSessionsByRecency,
  toSessionSummary,
} from './utils/session-metadata.util';

@Injectable()
export class SessionsService {
  private readonly logger = new Logger(SessionsService.name);

  constructor(private readonly redisService: RedisService) {}

  // ============================================================
  // CREATE SESSION
  // ============================================================
  async createSession(
    data: CreateSessionData,
    ttlSeconds: number,
  ): Promise<void> {
    const redis = this.redisService.getClient();

    const sessionRedisKey = sessionKey(data.userId, data.tokenId);

    const tokenRedisKey = sessionTokenKey(data.tokenId);

    const userRedisKey = userSessionsKey(data.userId);

    const serialized = JSON.stringify(data);

    await redis.set(sessionRedisKey, serialized, {
      EX: ttlSeconds,
    });

    await redis.set(tokenRedisKey, data.userId, {
      EX: ttlSeconds,
    });

    await redis.sAdd(userRedisKey, data.tokenId);

    await redis.expire(userRedisKey, ttlSeconds + 60);

    this.logger.debug(`Session created: ${data.tokenId}`);
  }

  // ============================================================
  // GET SESSION
  // ============================================================
  async getSession(tokenId: string): Promise<SessionData | null> {
    const redis = this.redisService.getClient();

    const tokenRedisKey = sessionTokenKey(tokenId);

    const userId = await redis.get(tokenRedisKey);

    if (!userId) {
      return null;
    }

    const sessionRedisKey = sessionKey(userId, tokenId);

    const raw = await redis.get(sessionRedisKey);

    if (!raw) {
      await this.cleanupStaleSessionReference(userId, tokenId);

      return null;
    }

    return this.parseSessionData(raw);
  }

  /**
   * Atomically claims a refresh session for rotation by deleting the token
   * index once. Only the first caller succeeds; concurrent refresh attempts
   * with the same token receive null.
   */
  async claimSessionForRotation(
    tokenId: string,
    expectedUserId: string,
  ): Promise<SessionData | null> {
    const redis = this.redisService.getClient();
    const tokenRedisKey = sessionTokenKey(tokenId);
    const indexedUserId = await redis.getDel(tokenRedisKey);

    if (!indexedUserId || indexedUserId !== expectedUserId) {
      return null;
    }

    const sessionRedisKey = sessionKey(indexedUserId, tokenId);
    const raw = await redis.get(sessionRedisKey);

    if (!raw) {
      await this.cleanupStaleSessionReference(indexedUserId, tokenId);
      return null;
    }

    const session = this.parseSessionData(raw);

    if (!session || session.userId !== indexedUserId) {
      await this.cleanupStaleSessionReference(indexedUserId, tokenId);
      await redis.del(sessionRedisKey);
      return null;
    }

    session.lastUsedAt = new Date().toISOString();

    await redis.del(sessionRedisKey);
    await redis.sRem(userSessionsKey(indexedUserId), tokenId);

    return session;
  }

  // ============================================================
  // TOUCH SESSION (last used)
  // ============================================================

  /**
   * Records that a refresh token was presented while the session still
   * existed. Called immediately before rotation so audit metadata reflects
   * the final use of the outgoing session.
   */
  async touchSession(tokenId: string, userId: string): Promise<void> {
    const redis = this.redisService.getClient();
    const sessionRedisKey = sessionKey(userId, tokenId);
    const raw = await redis.get(sessionRedisKey);

    if (!raw) {
      return;
    }

    const session = this.parseSessionData(raw);

    if (!session) {
      await this.cleanupStaleSessionReference(userId, tokenId);
      return;
    }

    session.lastUsedAt = new Date().toISOString();

    const ttl = await redis.ttl(sessionRedisKey);

    if (ttl > 0) {
      await redis.set(sessionRedisKey, JSON.stringify(session), { EX: ttl });
    }
  }

  // ============================================================
  // REVOKE SESSION
  // ============================================================
  async revokeSession(tokenId: string, userId: string): Promise<void> {
    const redis = this.redisService.getClient();

    const tokenRedisKey = sessionTokenKey(tokenId);
    const indexedUserId = await redis.get(tokenRedisKey);

    if (indexedUserId && indexedUserId !== userId) {
      this.logger.warn(
        `Blocked cross-user session revocation userId=${userId} tokenId=${tokenId}`,
      );
      return;
    }

    const ownerId = indexedUserId ?? userId;

    await redis.del(sessionKey(ownerId, tokenId));
    await redis.del(tokenRedisKey);
    await redis.sRem(userSessionsKey(ownerId), tokenId);

    this.logger.debug(`Session revoked: ${tokenId}`);
  }

  // ============================================================
  // REVOKE ALL SESSIONS
  // ============================================================
  async revokeAllSessions(userId: string): Promise<number> {
    const redis = this.redisService.getClient();

    const userKey = userSessionsKey(userId);

    const tokenIds = await redis.sMembers(userKey);

    if (tokenIds.length === 0) {
      return 0;
    }

    const keys = [
      userKey,

      ...tokenIds.map((tokenId) => sessionKey(userId, tokenId)),

      ...tokenIds.map((tokenId) => sessionTokenKey(tokenId)),
    ];

    if (keys.length > 0) {
      await redis.del(keys);
    }

    this.logger.warn(`Revoked ${tokenIds.length} sessions for user ${userId}`);

    return tokenIds.length;
  }

  // ============================================================
  // LIST SESSIONS
  // ============================================================
  async listSessions(
    userId: string,
    currentTokenId?: string,
  ): Promise<SessionSummary[]> {
    const userKey = userSessionsKey(userId);

    const redis = this.redisService.getClient();

    const tokenIds = await redis.sMembers(userKey);

    if (tokenIds.length === 0) {
      return [];
    }

    const sessions: SessionSummary[] = [];

    for (const tokenId of tokenIds) {
      const key = sessionKey(userId, tokenId);

      const raw = await redis.get(key);

      if (!raw) {
        await this.cleanupStaleSessionReference(userId, tokenId);
        continue;
      }

      const session = this.parseSessionData(raw);

      if (!session || session.userId !== userId) {
        await this.cleanupStaleSessionReference(userId, tokenId);
        continue;
      }

      sessions.push(toSessionSummary(session, tokenId, currentTokenId));
    }

    return sessions.sort(compareSessionsByRecency);
  }

  private async cleanupStaleSessionReference(
    userId: string,
    tokenId: string,
  ): Promise<void> {
    const redis = this.redisService.getClient();

    await redis.del(sessionTokenKey(tokenId));
    await redis.sRem(userSessionsKey(userId), tokenId);
  }

  private parseSessionData(raw: string): SessionData | null {
    try {
      const parsed = JSON.parse(raw) as Partial<SessionData>;

      if (
        typeof parsed.userId !== 'string' ||
        typeof parsed.tokenId !== 'string'
      ) {
        return null;
      }

      return parsed as SessionData;
    } catch {
      this.logger.warn('Skipped malformed session record in Redis');
      return null;
    }
  }
}
