import { Injectable } from '@nestjs/common';
import { SmsPreviewStore } from './sms-preview.store';

@Injectable()
export class ConsoleSmsProvider {
  constructor(private readonly smsPreviewStore: SmsPreviewStore) {}

  async sendOtp(params: {
    userId: string;
    toPhone: string;
    code: string;
    expiresInMinutes: number;
  }): Promise<void> {
    this.smsPreviewStore.captureOtp(params);
  }
}
