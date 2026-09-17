import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { ConfigService } from '@nestjs/config';

import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user.interface';
import { Public } from '../../common/decorators/public.decorator';
import { EmailPreviewStore } from '../notifications/email-preview.store';
import { SmsPreviewStore } from '../notifications/sms-preview.store';
import { SessionContext } from '../sessions/interfaces/session.interface';
import { sanitizeSessionContext } from '../sessions/utils/session-metadata.util';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { DevEmailPreviewQueryDto } from './dto/dev-email-preview-query.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RegisterDto } from './dto/register.dto';
import { ResendVerificationEmailDto } from './dto/resend-verification-email.dto';
import { VerifyEmailQueryDto } from './dto/verify-email-query.dto';
import { DevOnlyGuard } from './guards/dev-only.guard';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { FacebookAuthGuard } from './guards/facebook-auth.guard';
import {
  FacebookOAuthConfiguredGuard,
  GoogleOAuthConfiguredGuard,
} from './guards/oauth-provider-configured.guard';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ConfirmPhoneOtpDto } from './dto/confirm-phone-otp.dto';
import {
  buildApiResetPasswordEndpoint,
  buildApiVerificationUrl,
  extractPasswordResetToken,
  extractVerificationToken,
} from './utils/verification-url.util';
import { User } from '../users/entities/user.entity';
import { PhoneVerificationService } from './phone-verification/phone-verification.service';

@ApiTags('Authentication')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly emailPreviewStore: EmailPreviewStore,
    private readonly smsPreviewStore: SmsPreviewStore,
    private readonly phoneVerificationService: PhoneVerificationService,
    private readonly configService: ConfigService,
  ) {}

  // ============================================================
  // REGISTER
  // ============================================================

  @Public()
  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Create a customer account' })
  @ApiResponse({ status: 201, description: 'Account created successfully' })
  @ApiResponse({ status: 409, description: 'Email or phone already in use' })
  async register(@Body() dto: RegisterDto) {
    const user = await this.authService.register(dto);

    return {
      message: 'Account created successfully',
      data: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    };
  }

  // ============================================================
  // EMAIL VERIFICATION
  // ============================================================

  @Public()
  @Get('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Verify an email address using a single-use token' })
  @ApiResponse({ status: 200, description: 'Email verified' })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  async verifyEmail(@Query() query: VerifyEmailQueryDto) {
    await this.authService.verifyEmail(query.token);

    return {
      message: 'Email verified successfully',
      data: { isEmailVerified: true },
    };
  }

  @Public()
  @Post('verify-email/resend')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Resend the email verification link' })
  @ApiResponse({
    status: 200,
    description: 'Verification email queued if applicable',
  })
  async resendVerificationEmail(@Body() dto: ResendVerificationEmailDto) {
    const result = await this.authService.resendVerificationEmail(dto.email);

    return { message: result.message, data: null };
  }

  @Public()
  @UseGuards(DevOnlyGuard)
  @Get('verify-email/dev-preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Development-only preview of the latest verification email',
    description:
      'Available only when NODE_ENV is development or test. Returns 404 in production.',
  })
  @ApiResponse({ status: 200, description: 'Latest verification preview' })
  @ApiResponse({ status: 404, description: 'Not found' })
  async getVerificationEmailPreview(@Query() query: DevEmailPreviewQueryDto) {
    const preview = this.emailPreviewStore.getVerificationPreview(query.email);

    if (!preview) {
      throw new NotFoundException(
        'No verification preview found for this email',
      );
    }

    const rawToken = extractVerificationToken(preview.verificationUrl);

    if (!rawToken) {
      throw new NotFoundException(
        'No verification preview found for this email',
      );
    }

    return {
      message: 'Development email preview',
      data: {
        to: preview.to,
        verificationUrl: preview.verificationUrl,
        apiVerifyUrl: buildApiVerificationUrl(this.configService, rawToken),
        capturedAt: preview.capturedAt,
      },
    };
  }

  // ============================================================
  // PHONE VERIFICATION
  // ============================================================

  @Post('verify-phone/send')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Send a phone verification OTP' })
  @ApiResponse({ status: 200, description: 'Generic acknowledgement' })
  async sendPhoneVerificationOtp(@CurrentUser() actor: AuthenticatedUser) {
    const result = await this.phoneVerificationService.sendOtp(actor);

    return { message: result.message, data: null };
  }

  @Post('verify-phone/confirm')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Confirm phone verification with a 6-digit OTP' })
  @ApiResponse({ status: 200, description: 'Phone verified' })
  @ApiResponse({ status: 400, description: 'Invalid or expired code' })
  async confirmPhoneVerificationOtp(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: ConfirmPhoneOtpDto,
  ) {
    const result = await this.phoneVerificationService.confirmOtp(
      actor,
      dto.code,
    );

    return {
      message: result.message,
      data: { isPhoneVerified: true },
    };
  }

  @Post('verify-phone/resend')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Resend the phone verification OTP' })
  @ApiResponse({ status: 200, description: 'Generic acknowledgement' })
  async resendPhoneVerificationOtp(@CurrentUser() actor: AuthenticatedUser) {
    const result = await this.phoneVerificationService.resendOtp(actor);

    return { message: result.message, data: null };
  }

  @UseGuards(DevOnlyGuard)
  @Get('verify-phone/dev-preview')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Development-only preview of the latest phone OTP',
    description:
      'Available only when NODE_ENV is development or test. Returns 404 in production.',
  })
  @ApiResponse({ status: 200, description: 'Latest phone OTP preview' })
  @ApiResponse({ status: 404, description: 'Not found' })
  async getPhoneVerificationPreview(@CurrentUser('id') userId: string) {
    const preview = this.smsPreviewStore.getPreview(userId);

    if (!preview) {
      throw new NotFoundException(
        'No phone verification preview found for this account',
      );
    }

    return {
      message: 'Development phone OTP preview',
      data: {
        capturedAt: preview.capturedAt,
        expiresInMinutes: preview.expiresInMinutes,
        code: preview.code,
      },
    };
  }

  // ============================================================
  // LOGIN
  // ============================================================

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Sign in with email and password' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(@Body() dto: LoginDto, @Req() request: Request) {
    const data = await this.authService.login(
      dto.email,
      dto.password,
      this.sessionContext(request),
    );

    return { message: 'Login successful', data };
  }

  // ============================================================
  // REFRESH
  // ============================================================

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'Exchange a refresh token for a new token pair',
    description:
      'Refresh tokens are single-use. Presenting one twice revokes every session for that account.',
  })
  @ApiResponse({ status: 200, description: 'Tokens rotated' })
  @ApiResponse({ status: 401, description: 'Invalid, expired or reused token' })
  async refresh(@Body() dto: RefreshTokenDto, @Req() request: Request) {
    const data = await this.authService.refreshTokens(
      dto.refreshToken,
      this.sessionContext(request),
    );

    return { message: 'Tokens refreshed successfully', data };
  }

  // ============================================================
  // LOGOUT
  // ============================================================

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'End the session for the given refresh token' })
  @ApiResponse({ status: 200, description: 'Logged out' })
  async logout(@Body() dto: RefreshTokenDto) {
    await this.authService.logout(dto.refreshToken);

    return { message: 'Logged out successfully', data: null };
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'End every session on every device' })
  @ApiResponse({ status: 200, description: 'All sessions revoked' })
  async logoutAll(@CurrentUser('id') userId: string) {
    const revokedCount = await this.authService.logoutAll(userId);

    return {
      message: 'Signed out of all devices',
      data: { revokedCount },
    };
  }

  // ============================================================
  // SESSION MANAGEMENT
  // ============================================================

  @Get('sessions')
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'List active sessions for the current account' })
  @ApiResponse({ status: 200, description: 'Active sessions' })
  async listSessions(
    @CurrentUser('id') userId: string,
    @CurrentUser('sessionId') sessionId?: string,
  ) {
    const sessions = await this.authService.listSessions(userId, sessionId);

    return { message: 'Active sessions', data: sessions };
  }

  @Delete('sessions/:tokenId')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Revoke a single session' })
  @ApiResponse({ status: 200, description: 'Session revoked' })
  @ApiResponse({ status: 401, description: 'Session not found' })
  async revokeSession(
    @CurrentUser('id') userId: string,
    @Param('tokenId', ParseUUIDPipe) tokenId: string,
  ) {
    await this.authService.revokeSession(userId, tokenId);

    return { message: 'Session revoked', data: null };
  }

  @Patch('password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Change the password for the current account' })
  @ApiResponse({ status: 200, description: 'Password changed; sign in again' })
  @ApiResponse({ status: 401, description: 'Current password is incorrect' })
  @ApiResponse({
    status: 400,
    description: 'Invalid password or OAuth-only account',
  })
  async changePassword(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
    @Req() request: Request,
  ) {
    await this.authService.changePassword(
      actor,
      dto.currentPassword,
      dto.newPassword,
      {
        ipAddress: request.ip ?? null,
        userAgent:
          typeof request.headers['user-agent'] === 'string'
            ? request.headers['user-agent']
            : null,
      },
    );

    return {
      message: 'Password changed successfully. Please sign in again.',
      data: null,
    };
  }

  // ============================================================
  // PASSWORD RESET
  // ============================================================

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })
  @ApiOperation({ summary: 'Request a password reset link' })
  @ApiResponse({ status: 200, description: 'Generic acknowledgement' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    const result = await this.authService.forgotPassword(dto.email);

    return { message: result.message, data: null };
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Reset the password using a single-use token' })
  @ApiResponse({ status: 200, description: 'Password reset successfully' })
  @ApiResponse({ status: 400, description: 'Invalid or expired token' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.authService.resetPassword(dto.token, dto.newPassword);

    return {
      message: 'Password reset successfully. Please sign in again.',
      data: null,
    };
  }

  @Public()
  @UseGuards(DevOnlyGuard)
  @Get('reset-password/dev-preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Development-only preview of the latest password reset email',
    description:
      'Available only when NODE_ENV is development or test. Returns 404 in production.',
  })
  @ApiResponse({ status: 200, description: 'Latest password reset preview' })
  @ApiResponse({ status: 404, description: 'Not found' })
  async getPasswordResetPreview(@Query() query: DevEmailPreviewQueryDto) {
    const preview = this.emailPreviewStore.getPasswordResetPreview(query.email);

    if (!preview) {
      throw new NotFoundException(
        'No password reset preview found for this email',
      );
    }

    const rawToken = extractPasswordResetToken(preview.resetUrl);

    if (!rawToken) {
      throw new NotFoundException(
        'No password reset preview found for this email',
      );
    }

    return {
      message: 'Development email preview',
      data: {
        to: preview.to,
        resetUrl: preview.resetUrl,
        apiResetEndpoint: buildApiResetPasswordEndpoint(this.configService),
        capturedAt: preview.capturedAt,
      },
    };
  }

  /** Captures device details so the session list is recognisable to the user. */
  private sessionContext(request: Request): SessionContext {
    return sanitizeSessionContext({
      userAgent: request.get('user-agent') ?? null,
      ipAddress: request.ip ?? null,
    });
  }

  @Public()
  @Get('google')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseGuards(GoogleOAuthConfiguredGuard, GoogleAuthGuard)
  @ApiOperation({
    summary: 'Login with Google',
  })
  async googleLogin() {
    /*
     * Passport redirects the browser
     * to Google automatically.
     */
  }

  @Public()
  @Get('google/callback')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @UseGuards(GoogleOAuthConfiguredGuard, GoogleAuthGuard)
  @ApiOperation({
    summary: 'Google OAuth callback',
  })
  async googleCallback(@Req() request: Request) {
    const user = request.user as User;

    const result = await this.authService.loginWithOAuth(
      user,
      this.sessionContext(request),
    );

    return {
      message: 'Google authentication successful',
      data: result,
    };
  }

  @Public()
  @Get('facebook')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @UseGuards(FacebookOAuthConfiguredGuard, FacebookAuthGuard)
  @ApiOperation({
    summary: 'Login with Facebook',
  })
  async facebookLogin() {
    /*
     * Passport redirects to Facebook.
     */
  }

  @Public()
  @Get('facebook/callback')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @UseGuards(FacebookOAuthConfiguredGuard, FacebookAuthGuard)
  @ApiOperation({
    summary: 'Facebook OAuth callback',
  })
  async facebookCallback(@Req() request: Request) {
    const user = request.user as User;

    const result = await this.authService.loginWithOAuth(
      user,
      this.sessionContext(request),
    );

    return {
      message: 'Facebook authentication successful',
      data: result,
    };
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @ApiOperation({
    summary: 'Get the currently authenticated user',
  })
  async me(@CurrentUser() user: any) {
    return {
      message: 'Authenticated user',
      data: user,
    };
  }
}
