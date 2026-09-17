import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

import { Role } from '../../../common/enums/role.enum';
import { SessionsService } from '../../sessions/sessions.service';
import { UsersService } from '../../users/users.service';
import { JwtPayload } from '../types/jwt-payload.type';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    private readonly usersService: UsersService,
    private readonly sessionsService: SessionsService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

      ignoreExpiration: false,

      secretOrKey: configService.getOrThrow<string>('jwt.accessSecret'),

      issuer: configService.getOrThrow<string>('jwt.issuer'),
      audience: configService.getOrThrow<string>('jwt.audience'),

      // Explicitly enforce the JWT algorithm.
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload) {
    // ============================================================
    // 1. BASIC PAYLOAD VALIDATION
    // ============================================================

    if (!payload || typeof payload !== 'object') {
      throw new UnauthorizedException('Invalid access token');
    }

    // ============================================================
    // 2. TOKEN TYPE
    // ============================================================

    if (payload.type !== 'access') {
      throw new UnauthorizedException('Invalid access token');
    }

    // ============================================================
    // 3. REQUIRED CLAIMS
    // ============================================================

    if (typeof payload.sub !== 'string' || !payload.sub.trim()) {
      throw new UnauthorizedException('Invalid access token');
    }

    if (typeof payload.email !== 'string' || !payload.email.trim()) {
      throw new UnauthorizedException('Invalid access token');
    }

    if (!payload.role) {
      throw new UnauthorizedException('Invalid access token');
    }

    // ============================================================
    // 4. ISSUED-AT VALIDATION
    // ============================================================

    if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat)) {
      throw new UnauthorizedException('Invalid access token');
    }

    // ============================================================
    // 5. EXPIRATION CLAIM
    // ============================================================

    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
      throw new UnauthorizedException('Invalid access token');
    }

    // Passport/JWT already checks expiration because
    // ignoreExpiration is false, but we explicitly validate
    // the claim's structure as defense in depth.

    // ============================================================
    // 6. LOAD CURRENT USER
    // ============================================================

    const user = await this.usersService.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Account no longer exists');
    }

    if (user.isBlocked) {
      throw new UnauthorizedException('Your account has been blocked');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account is inactive');
    }

    // ============================================================
    // 7. ROLE CONSISTENCY
    // ============================================================

    if (user.role !== payload.role) {
      throw new UnauthorizedException('Invalid access token');
    }

    // ============================================================
    // 8. GLOBAL TOKEN INVALIDATION
    // ============================================================

    if (user.tokensInvalidBefore) {
      const issuedAtMs = payload.iat * 1000;

      if (issuedAtMs < user.tokensInvalidBefore.getTime()) {
        throw new UnauthorizedException(
          'This session has expired. Please sign in again.',
        );
      }
    }

    // ============================================================
    // 9. SESSION REVOCATION (single-device logout / rotation)
    // ============================================================

    const sessionId = this.extractSessionId(payload.jti);

    if (sessionId) {
      const liveSession = await this.sessionsService.getSession(sessionId);

      if (!liveSession || liveSession.userId !== user.id) {
        throw new UnauthorizedException(
          'This session has expired. Please sign in again.',
        );
      }
    }

    // ============================================================
    // 10. RETURN CURRENT AUTHENTICATED USER
    // ============================================================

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
