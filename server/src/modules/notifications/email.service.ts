import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { EmailPreviewStore } from './email-preview.store';
import { ResendEmailProvider } from './resend-email.provider';
import { buildEmailVerificationTemplate } from './templates/email-verification.template';
import { buildPasswordResetTemplate } from './templates/password-reset.template';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly emailPreviewStore: EmailPreviewStore,
    private readonly resendEmailProvider: ResendEmailProvider,
  ) {}

  async sendVerificationEmail(params: {
    to: string;
    firstName: string;
    verificationUrl: string;
    expiresInHours: number;
  }): Promise<void> {
    const template = buildEmailVerificationTemplate(params);

    this.emailPreviewStore.captureVerificationEmail({
      to: params.to,
      verificationUrl: params.verificationUrl,
      subject: template.subject,
    });

    await this.deliverEmail({
      operation: 'verification',
      to: params.to,
      template,
    });
  }

  async sendPasswordResetEmail(params: {
    to: string;
    firstName: string;
    resetUrl: string;
    expiresInHours: number;
  }): Promise<void> {
    const template = buildPasswordResetTemplate(params);

    this.emailPreviewStore.capturePasswordResetEmail({
      to: params.to,
      resetUrl: params.resetUrl,
      subject: template.subject,
    });

    await this.deliverEmail({
      operation: 'password-reset',
      to: params.to,
      template,
    });
  }

  private async deliverEmail(params: {
    operation: 'verification' | 'password-reset';
    to: string;
    template: { subject: string; text: string; html: string };
  }): Promise<void> {
    const provider = this.configService.get<string>(
      'email.emailProvider',
      'preview',
    );
    const operationLabel =
      params.operation === 'verification' ? 'Verification' : 'Password reset';

    if (provider === 'preview') {
      this.logger.log(`${operationLabel} email queued for ${params.to}`);

      if (this.configService.get<string>('app.environment') === 'development') {
        this.logger.debug(
          `${operationLabel} email subject queued: ${params.template.subject}`,
        );
      }

      return;
    }

    if (provider === 'resend') {
      const from = this.configService.get<string>('email.fromAddress', '');

      try {
        await this.resendEmailProvider.sendTransactionalEmail({
          from,
          to: params.to,
          subject: params.template.subject,
          html: params.template.html,
          text: params.template.text,
        });

        this.logger.log(`${operationLabel} email sent for ${params.to}`);
      } catch {
        this.logger.error(
          `Email delivery failed (operation=${params.operation}, provider=resend, to=${params.to})`,
        );
      }
    }
  }
}
