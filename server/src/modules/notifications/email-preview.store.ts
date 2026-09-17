import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface EmailVerificationPreview {
  to: string;
  verificationUrl: string;
  subject: string;
  capturedAt: string;
}

export interface PasswordResetPreview {
  to: string;
  resetUrl: string;
  subject: string;
  capturedAt: string;
}

@Injectable()
export class EmailPreviewStore {
  private readonly verificationPreviews = new Map<
    string,
    EmailVerificationPreview
  >();

  private readonly passwordResetPreviews = new Map<
    string,
    PasswordResetPreview
  >();

  constructor(private readonly configService: ConfigService) {}

  isEnabled(): boolean {
    const environment = this.configService.get<string>(
      'app.environment',
      'development',
    );

    return environment === 'development' || environment === 'test';
  }

  captureVerificationEmail(params: {
    to: string;
    verificationUrl: string;
    subject: string;
  }): void {
    if (!this.isEnabled()) {
      return;
    }

    this.verificationPreviews.set(params.to.trim().toLowerCase(), {
      to: params.to.trim().toLowerCase(),
      verificationUrl: params.verificationUrl,
      subject: params.subject,
      capturedAt: new Date().toISOString(),
    });
  }

  capturePasswordResetEmail(params: {
    to: string;
    resetUrl: string;
    subject: string;
  }): void {
    if (!this.isEnabled()) {
      return;
    }

    this.passwordResetPreviews.set(params.to.trim().toLowerCase(), {
      to: params.to.trim().toLowerCase(),
      resetUrl: params.resetUrl,
      subject: params.subject,
      capturedAt: new Date().toISOString(),
    });
  }

  getVerificationPreview(email: string): EmailVerificationPreview | null {
    if (!this.isEnabled()) {
      return null;
    }

    return this.verificationPreviews.get(email.trim().toLowerCase()) ?? null;
  }

  getPasswordResetPreview(email: string): PasswordResetPreview | null {
    if (!this.isEnabled()) {
      return null;
    }

    return this.passwordResetPreviews.get(email.trim().toLowerCase()) ?? null;
  }

  clear(): void {
    this.verificationPreviews.clear();
    this.passwordResetPreviews.clear();
  }
}
