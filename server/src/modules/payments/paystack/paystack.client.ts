import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import {
  PaystackApiResponse,
  PaystackInitializeData,
  PaystackInitializePayload,
  PaystackVerifyTransaction,
} from './paystack.types';
import { PaystackNotConfiguredException } from '../exceptions/payment.exceptions';

@Injectable()
export class PaystackClient {
  private readonly logger = new Logger(PaystackClient.name);

  constructor(private readonly configService: ConfigService) {}

  getSecretKey(): string {
    const secretKey = this.configService.get<string>(
      'payment.paystack.secretKey',
    );

    if (!secretKey) {
      throw new PaystackNotConfiguredException();
    }

    return secretKey;
  }

  async initializeTransaction(
    payload: PaystackInitializePayload,
  ): Promise<PaystackInitializeData> {
    const response = await this.request<PaystackInitializeData>(
      '/transaction/initialize',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );

    return response.data;
  }

  async verifyTransaction(
    reference: string,
  ): Promise<PaystackVerifyTransaction> {
    const response = await this.request<PaystackVerifyTransaction>(
      `/transaction/verify/${encodeURIComponent(reference)}`,
      { method: 'GET' },
    );

    return response.data;
  }

  private async request<T>(
    path: string,
    init: RequestInit,
  ): Promise<PaystackApiResponse<T>> {
    const secretKey = this.getSecretKey();
    const response = await fetch(`https://api.paystack.co${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
    });

    const body = (await response.json()) as PaystackApiResponse<T>;

    if (!response.ok || !body.status) {
      this.logger.warn(
        `Paystack request failed (${response.status}): ${body.message ?? 'Unknown error'}`,
      );

      throw new Error(body.message ?? 'Paystack request failed');
    }

    return body;
  }
}
