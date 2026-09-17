import { UnauthorizedException } from '@nestjs/common';
import { JwtPayload } from '../types/jwt-payload.type';
import { User } from 'src/modules/users/entities/user.entity';

export function assertTokenNotGloballyRevoked(
  user: User,
  payload: JwtPayload,
): void {
  if (!user.tokensInvalidBefore || !payload.iat) {
    return;
  }

  const issuedAtMs = payload.iat * 1000;

  if (issuedAtMs < user.tokensInvalidBefore.getTime()) {
    throw new UnauthorizedException(
      'This session has expired. Please sign in again.',
    );
  }
}
