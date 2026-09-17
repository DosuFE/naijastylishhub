import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { ExtractJwt } from 'passport-jwt';
import type { Request } from 'express';

import type { AuthenticatedUser } from '../../../common/interfaces/authenticated-user.interface';
import { SessionsService } from '../../sessions/sessions.service';
import { UsersService } from '../../users/users.service';
import type { JwtPayload } from '../../auth/types/jwt-payload.type';

/**
 * Attempts JWT authentication but never blocks the request. Invalid or missing
 * tokens are ignored so public cart routes can serve guests.
 */
@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(request);

    if (!token) {
      return true;
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
        issuer: this.configService.getOrThrow<string>('jwt.issuer'),
        audience: this.configService.getOrThrow<string>('jwt.audience'),
        algorithms: ['HS256'],
      });

      const user = await this.validatePayload(payload);

      if (user) {
        request.user = user;
      }
    } catch {
      // Treat invalid bearer tokens as guest traffic.
    }

    return true;
  }

  private async validatePayload(
    payload: JwtPayload,
  ): Promise<AuthenticatedUser | null> {
    if (
      !payload ||
      payload.type !== 'access' ||
      typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string' ||
      !payload.role
    ) {
      return null;
    }

    const user = await this.usersService.findById(payload.sub);

    if (
      !user ||
      user.isBlocked ||
      !user.isActive ||
      user.role !== payload.role
    ) {
      return null;
    }

    if (user.tokensInvalidBefore) {
      const issuedAtMs = (payload.iat ?? 0) * 1000;

      if (issuedAtMs < user.tokensInvalidBefore.getTime()) {
        return null;
      }
    }

    const sessionId = this.extractSessionId(payload.jti);

    if (sessionId) {
      const liveSession = await this.sessionsService.getSession(sessionId);

      if (!liveSession || liveSession.userId !== user.id) {
        return null;
      }
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      ...(sessionId ? { sessionId } : {}),
    };
  }

  private extractSessionId(jti: unknown): string | undefined {
    if (typeof jti !== 'string') {
      return undefined;
    }

    const trimmed = jti.trim();

    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        trimmed,
      )
    ) {
      return undefined;
    }

    return trimmed;
  }
}
