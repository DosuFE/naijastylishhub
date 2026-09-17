import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID, timingSafeEqual } from 'crypto';
import type { CookieOptions, Response } from 'express';

import {
  CART_SESSION_COOKIE,
  GUEST_CART_TTL_MS,
} from '../constants/cart.constants';
import type { ResolvedCartSession } from '../types/cart-response.type';

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class CartSessionService {
  constructor(private readonly configService: ConfigService) {}

  readSessionId(rawCookie?: string): string | null {
    if (!rawCookie?.trim()) {
      return null;
    }

    return this.verifySignedValue(rawCookie.trim());
  }

  issueSession(existingSessionId?: string | null): ResolvedCartSession {
    if (existingSessionId) {
      return {
        sessionId: existingSessionId,
        isNew: false,
        rotated: false,
      };
    }

    return {
      sessionId: randomUUID(),
      isNew: true,
      rotated: false,
    };
  }

  rotateSession(): ResolvedCartSession {
    return {
      sessionId: randomUUID(),
      isNew: true,
      rotated: true,
    };
  }

  writeSessionCookie(response: Response, sessionId: string): void {
    response.cookie(
      CART_SESSION_COOKIE,
      this.sign(sessionId),
      this.cookieOptions(),
    );
  }

  clearSessionCookie(response: Response): void {
    response.clearCookie(CART_SESSION_COOKIE, this.cookieOptions());
  }

  sign(sessionId: string): string {
    const signature = createHmac('sha256', this.signingSecret())
      .update(sessionId)
      .digest('base64url');

    return `${sessionId}.${signature}`;
  }

  private verifySignedValue(value: string): string | null {
    const separatorIndex = value.lastIndexOf('.');

    if (separatorIndex <= 0) {
      return null;
    }

    const sessionId = value.slice(0, separatorIndex);
    const providedSignature = value.slice(separatorIndex + 1);

    if (!UUID_V4_PATTERN.test(sessionId) || !providedSignature) {
      return null;
    }

    const expectedSignature = createHmac('sha256', this.signingSecret())
      .update(sessionId)
      .digest('base64url');

    const providedBuffer = Buffer.from(providedSignature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (
      providedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(providedBuffer, expectedBuffer)
    ) {
      return null;
    }

    return sessionId;
  }

  private signingSecret(): string {
    return this.configService.getOrThrow<string>('jwt.accessSecret');
  }

  private cookieOptions(): CookieOptions {
    const isProduction =
      this.configService.get<string>('app.environment') === 'production';

    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: GUEST_CART_TTL_MS,
    };
  }
}
