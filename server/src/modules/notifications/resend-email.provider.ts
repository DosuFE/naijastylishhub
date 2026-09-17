import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

import {
  EmailDeliveryFailedError,
  TransactionalEmailPayload,
} from './email-delivery.types';

@Injectable()
export class ResendEmailProvider {
  private readonly logger = new Logger(ResendEmailProvider.name);

  private readonly client: Resend | null;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService
      .get<string>('email.resendApiKey', '')
      .trim();

    this.client = apiKey ? new Resend(apiKey) : null;
  }

  async sendTransactionalEmail(
    payload: TransactionalEmailPayload,
  ): Promise<void> {
    if (!this.client) {
      throw new EmailDeliveryFailedError('Resend client is not configured');
    }

    const { data, error } = await this.client.emails.send({
      from: payload.from,
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });

    if (error) {
      this.logger.error(
        `Resend delivery failed (${error.name ?? 'unknown'}): ${error.message ?? 'unknown error'}`,
      );
      throw new EmailDeliveryFailedError('Transactional email delivery failed');
    }

    if (!data?.id) {
      this.logger.error('Resend delivery failed: empty response id');
      throw new EmailDeliveryFailedError('Transactional email delivery failed');
    }
  }
}
