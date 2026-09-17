import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import type { StringValue } from 'ms';

import { AuthProvider } from '../../common/enums/auth-provider.enum';
import { durationToSeconds } from '../../common/utils/duration.util';
import { normalizeNigerianPhone } from '../../common/utils/phone.util';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { AuditLogService } from '../audit/audit-log.service';
import type { AuditRequestMetadata } from '../audit/types/audit-log.types';
import { SessionContext } from '../sessions/interfaces/session.interface';
import { SessionsService } from '../sessions/sessions.service';
import { sanitizeSessionContext } from '../sessions/utils/session-metadata.util';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import {
  AuthResponse,
  AuthUserSummary,
  TokenPair,
} from './types/auth-response.type';
import { JwtPayload, RefreshTokenPayload } from './types/jwt-payload.type';

import { OAuthUserData } from './types/oauth-user.type';
import { EmailVerificationService } from './email-verification/email-verification.service';
import { PasswordResetService } from './password-reset/password-reset.service';
import { PASSWORD_RESET_INVALID_MESSAGE } from './password-reset/password-reset.constants';
import { LoginAttemptService } from './login-attempt/login-attempt.service';

const UNVERIFIED_EMAIL_LOGIN_MESSAGE =
  'Please verify your email before signing in.';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  private readonly bcryptRounds = 12;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly sessionsService: SessionsService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly passwordResetService: PasswordResetService,
    private readonly loginAttemptService: LoginAttemptService,
    private readonly auditLogService: AuditLogService,
  ) {}

  // ============================================================
  // REGISTRATION
  // ============================================================

  async register(dto: RegisterDto): Promise<User> {
    const email = dto.email.trim().toLowerCase();

    if (await this.usersService.existsByEmail(email)) {
      // See SECURITY-NOTES.md — distinct 409 messages are an accepted enumeration risk.
      throw new ConflictException('An account with this email already exists');
    }

    const phone = dto.phone ? normalizeNigerianPhone(dto.phone) : null;

    if (phone && (await this.usersService.findByPhone(phone))) {
      throw new ConflictException(
        'An account with this phone number already exists',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, this.bcryptRounds);

    const user = await this.usersService.createUser({
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      email,
      phone,
      passwordHash,
      provider: AuthProvider.LOCAL,
    });

    await this.emailVerificationService.issueVerificationEmail(user);

    return user;
  }

  // ============================================================
  // LOGIN
  // ============================================================

  async login(
    email: string,
    password: string,
    context: SessionContext = {},
  ): Promise<AuthResponse> {
    const normalizedEmail = this.loginAttemptService.normalizeEmail(email);

    await this.loginAttemptService.assertLoginAllowed(normalizedEmail);

    try {
      const user = await this.validateCredentials(email, password);

      await this.loginAttemptService.clearLoginAttempts(normalizedEmail);
      await this.usersService.recordLogin(user.id);

      const tokens = await this.issueTokens(user, context);
      return { user: this.toUserSummary(user), ...tokens };
    } catch (error) {
      if (this.shouldRecordFailedLogin(error)) {
        await this.loginAttemptService.recordFailedAttempt(normalizedEmail);
      }

      throw error;
    }
  }

  async validateCredentials(email: string, password: string): Promise<User> {
    const user = await this.usersService.findByEmailWithPassword(
      email.trim().toLowerCase(),
    );

    const invalidCredentials = new UnauthorizedException(
      'Invalid email or password',
    );

    if (!user?.passwordHash) {
      await bcrypt.compare(password, '$2b$12$invalidinvalidinvalidinvalidinva');
      throw invalidCredentials;
    }

    if (!(await bcrypt.compare(password, user.passwordHash))) {
      throw invalidCredentials;
    }

    this.assertAccountUsable(user);
    this.assertLocalEmailVerified(user);

    return user;
  }

  private shouldRecordFailedLogin(error: unknown): boolean {
    if (!(error instanceof UnauthorizedException)) {
      return false;
    }

    return (
      error.message === 'Invalid email or password' ||
      error.message === UNVERIFIED_EMAIL_LOGIN_MESSAGE
    );
  }

  private assertLocalEmailVerified(user: User): void {
    if (user.provider === AuthProvider.LOCAL && !user.isEmailVerified) {
      throw new UnauthorizedException(UNVERIFIED_EMAIL_LOGIN_MESSAGE);
    }
  }

  // ============================================================
  // REFRESH TOKEN ROTATION
  // ============================================================
  async refreshTokens(
    refreshToken: string,
    context: SessionContext = {},
  ): Promise<AuthResponse> {
    const payload = this.verifyRefreshToken(refreshToken);

    const session = await this.sessionsService.claimSessionForRotation(
      payload.jti,
      payload.sub,
    );

    if (!session) {
      await this.handleRefreshTokenReuse(payload.sub, payload.jti);

      throw new UnauthorizedException(
        'This session has expired. Please sign in again.',
      );
    }

    const user = await this.usersService.findById(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Account no longer exists');
    }

    this.assertAccountUsable(user);
    this.assertTokenNotGloballyRevoked(user, payload);

    const inheritedContext: SessionContext = {
      userAgent: session.userAgent ?? context.userAgent ?? null,
      ipAddress: session.ipAddress ?? context.ipAddress ?? null,
    };

    const tokens = await this.issueTokens(user, inheritedContext, payload.jti);
    return { user: this.toUserSummary(user), ...tokens };
  }

  // ============================================================
  // LOGOUT / REVOCATION
  // ============================================================

  async logout(refreshToken: string): Promise<void> {
    let payload: RefreshTokenPayload;

    try {
      payload = this.verifyRefreshToken(refreshToken);
    } catch {
      return;
    }

    await this.sessionsService.revokeSession(payload.jti, payload.sub);
  }

  async revokeSession(userId: string, tokenId: string): Promise<void> {
    const session = await this.sessionsService.getSession(tokenId);

    if (session && session.userId !== userId) {
      throw new UnauthorizedException('Session not found');
    }

    await this.sessionsService.revokeSession(tokenId, userId);
  }

  private async invalidateUserSessions(userId: string): Promise<number> {
    const revoked = await this.sessionsService.revokeAllSessions(userId);

    await this.usersService.invalidateTokensBefore(userId, new Date());

    return revoked;
  }

  /**
   * A refresh token was presented without a matching Redis session — either
   * reuse of a rotated token or a replay after revocation. Revoke every
   * session and bump `tokensInvalidBefore` so outstanding access tokens die
   * immediately rather than living out their 15-minute window.
   */
  private async handleRefreshTokenReuse(
    userId: string,
    tokenId: string,
  ): Promise<void> {
    this.logger.warn(
      `Refresh token reuse detected userId=${userId} tokenId=${tokenId}`,
    );

    await this.invalidateUserSessions(userId);
  }

  async logoutAll(userId: string): Promise<number> {
    return this.invalidateUserSessions(userId);
  }

  async listSessions(userId: string, currentTokenId?: string) {
    return this.sessionsService.listSessions(userId, currentTokenId);
  }

  async revokeUserSessions(userId: string): Promise<number> {
    return this.invalidateUserSessions(userId);
  }

  // ============================================================
  // PASSWORD CHANGE
  // ============================================================

  async changePassword(
    actor: AuthenticatedUser,
    currentPassword: string,
    newPassword: string,
    metadata?: AuditRequestMetadata,
  ): Promise<void> {
    const userId = actor.id;
    const user = await this.usersService.findByIdWithPassword(userId);

    if (!user) {
      throw new UnauthorizedException('Account no longer exists');
    }

    this.assertAccountUsable(user);

    if (!user.passwordHash) {
      throw new BadRequestException(
        'This account does not have a password. Sign in with your social provider.',
      );
    }

    const currentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.passwordHash,
    );

    if (!currentPasswordValid) {
      await bcrypt.compare(
        newPassword,
        '$2b$12$invalidinvalidinvalidinvalidinva',
      );

      throw new UnauthorizedException('Current password is incorrect');
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException(
        'New password must be different from your current password',
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, this.bcryptRounds);

    await this.usersService.updatePassword(userId, passwordHash);
    await this.invalidateUserSessions(userId);

    await this.auditLogService.recordAfterMutation(() =>
      this.auditLogService.recordPasswordChanged({
        actor,
        metadata,
      }),
    );
  }

  // ============================================================
  // EMAIL VERIFICATION
  // ============================================================

  async verifyEmail(token: string): Promise<void> {
    return this.emailVerificationService.verifyEmail(token);
  }

  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    return this.emailVerificationService.resendVerificationEmail(email);
  }

  // ============================================================
  // PASSWORD RESET
  // ============================================================

  async forgotPassword(email: string): Promise<{ message: string }> {
    return this.passwordResetService.requestPasswordReset(email);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const userId = await this.passwordResetService.consumeResetToken(token);

    if (!userId) {
      throw new BadRequestException(PASSWORD_RESET_INVALID_MESSAGE);
    }

    const user = await this.usersService.findByIdWithPassword(userId);

    if (!user) {
      throw new BadRequestException(PASSWORD_RESET_INVALID_MESSAGE);
    }

    this.assertAccountUsable(user);

    if (!user.passwordHash) {
      throw new BadRequestException(PASSWORD_RESET_INVALID_MESSAGE);
    }

    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      throw new BadRequestException(
        'New password must be different from your current password',
      );
    }

    const passwordHash = await bcrypt.hash(newPassword, this.bcryptRounds);

    await this.usersService.updatePassword(userId, passwordHash);
    await this.invalidateUserSessions(userId);
  }

  // ============================================================
  // TOKEN ISSUANCE
  // ============================================================
  private async issueTokens(
    user: User,
    context: SessionContext,
    rotatedFrom: string | null = null,
  ): Promise<TokenPair> {
    const accessExpiresIn = this.configService.get<string>(
      'jwt.accessExpiresIn',
      '15m',
    );
    const refreshExpiresIn = this.configService.get<string>(
      'jwt.refreshExpiresIn',
      '7d',
    );

    const tokenId = randomUUID();
    const safeContext = sanitizeSessionContext(context);
    const jwtSignBase = {
      issuer: this.configService.getOrThrow<string>('jwt.issuer'),
      audience: this.configService.getOrThrow<string>('jwt.audience'),
    };

    const accessToken = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: 'access',
        jti: tokenId,
      } satisfies JwtPayload,
      {
        ...jwtSignBase,
        secret: this.configService.getOrThrow<string>('jwt.accessSecret'),
        expiresIn: accessExpiresIn as StringValue,
      },
    );

    const refreshToken = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        type: 'refresh',
        jti: tokenId,
      } satisfies JwtPayload,
      {
        ...jwtSignBase,
        secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
        expiresIn: refreshExpiresIn as StringValue,
      },
    );

    const refreshTtlSeconds = durationToSeconds(refreshExpiresIn);
    const now = new Date();

    await this.sessionsService.createSession(
      {
        userId: user.id,
        tokenId,
        createdAt: now.toISOString(),
        expiresAt: new Date(
          now.getTime() + refreshTtlSeconds * 1000,
        ).toISOString(),
        lastUsedAt: now.toISOString(),
        userAgent: safeContext.userAgent,
        ipAddress: safeContext.ipAddress,
        rotatedFrom,
      },
      refreshTtlSeconds,
    );

    return {
      accessToken,
      refreshToken,
      expiresIn: durationToSeconds(accessExpiresIn),
      tokenType: 'Bearer',
    };
  }

  private verifyRefreshToken(token: string): RefreshTokenPayload {
    if (!token?.trim()) {
      throw new UnauthorizedException('Refresh token is required');
    }

    let payload: JwtPayload;

    try {
      payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
        algorithms: ['HS256'],
        issuer: this.configService.getOrThrow<string>('jwt.issuer'),
        audience: this.configService.getOrThrow<string>('jwt.audience'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh' || !payload.jti || !payload.sub) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return payload as RefreshTokenPayload;
  }

  private assertAccountUsable(user: User): void {
    if (user.isBlocked) {
      throw new UnauthorizedException(
        'Your account has been blocked. Please contact support.',
      );
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Your account is inactive');
    }
  }

  private assertTokenNotGloballyRevoked(user: User, payload: JwtPayload): void {
    if (!user.tokensInvalidBefore || !payload.iat) {
      return;
    }

    const issuedAtMs = payload.iat * 1000;

    if (issuedAtMs < user.tokensInvalidBefore.getTime()) {
      this.logger.warn(
        `Rejected refresh token issued before global revocation for user ${user.id}`,
      );

      throw new UnauthorizedException(
        'This session has expired. Please sign in again.',
      );
    }
  }

  private toUserSummary(user: User): AuthUserSummary {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      isEmailVerified: user.isEmailVerified,
    };
  }

  // ============================================================
  // OAUTH USER VALIDATION
  // ============================================================
  async validateOAuthUser(data: OAuthUserData): Promise<User> {
    const { provider, providerId, email, firstName, lastName, avatar } = data;

    const authProvider =
      provider === 'google' ? AuthProvider.GOOGLE : AuthProvider.FACEBOOK;

    // ----------------------------------------------------------
    // 1. Find existing social account
    // ----------------------------------------------------------
    const existingProviderUser = await this.usersService.findByProvider(
      authProvider,
      providerId,
    );

    if (existingProviderUser) {
      this.assertAccountUsable(existingProviderUser);

      return existingProviderUser;
    }

    // ----------------------------------------------------------
    // 2. Prevent silent account linking
    // ----------------------------------------------------------
    if (email) {
      const existingEmailUser = await this.usersService.findByEmail(
        email.trim().toLowerCase(),
      );

      if (existingEmailUser) {
        throw new ConflictException(
          'An account with this email already exists. Please login and link your social account.',
        );
      }
    }

    // ----------------------------------------------------------
    // 3. Create new OAuth account
    // ----------------------------------------------------------
    return this.usersService.createUser({
      firstName: firstName.trim(),
      lastName: lastName.trim(),

      email: email?.trim().toLowerCase() ?? null,

      passwordHash: null,

      provider: authProvider,

      providerId,

      avatarUrl: avatar ?? null,

      isEmailVerified: true,

      isActive: true,

      isBlocked: false,
    });
  }

  // ============================================================
  // OAUTH LOGIN
  // ============================================================
  async loginWithOAuth(
    user: User,
    context: SessionContext = {},
  ): Promise<AuthResponse> {
    this.assertAccountUsable(user);

    await this.usersService.recordLogin(user.id);

    const tokens = await this.issueTokens(user, context);

    return {
      user: this.toUserSummary(user),
      ...tokens,
    };
  }
}
