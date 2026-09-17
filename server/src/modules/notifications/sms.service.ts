import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { ConsoleSmsProvider } from './console-sms.provider';

export class SmsDeliveryUnavailableError extends Error {
  constructor(message = 'SMS delivery is not configured') {
    super(message);
    this.name = 'SmsDeliveryUnavailableError';
  }
}

@Injectable()
export class SmsService {
  constructor(
    private readonly configService: ConfigService,
    private readonly consoleSmsProvider: ConsoleSmsProvider,
  ) {}

  async sendOtp(params: {
    userId: string;
    toPhone: string;
    code: string;
    expiresInMinutes: number;
  }): Promise<void> {
    const provider = this.configService.get<string>(
      'phone.smsProvider',
      'console',
    );

    if (provider === 'disabled') {
      throw new SmsDeliveryUnavailableError();
    }

    if (provider === 'console') {
      await this.consoleSmsProvider.sendOtp(params);
      return;
    }

    throw new SmsDeliveryUnavailableError();
  }
}
