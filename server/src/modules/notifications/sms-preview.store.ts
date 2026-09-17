import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface PhoneOtpPreview {
  userId: string;
  toPhone: string;
  code: string;
  capturedAt: string;
  expiresInMinutes: number;
}

@Injectable()
export class SmsPreviewStore {
  private readonly previews = new Map<string, PhoneOtpPreview>();

  constructor(private readonly configService: ConfigService) {}

  isEnabled(): boolean {
    const environment = this.configService.get<string>(
      'app.environment',
      'development',
    );

    return environment === 'development' || environment === 'test';
  }

  captureOtp(params: {
    userId: string;
    toPhone: string;
    code: string;
    expiresInMinutes: number;
  }): void {
    if (!this.isEnabled()) {
      return;
    }

    this.previews.set(params.userId, {
      userId: params.userId,
      toPhone: params.toPhone,
      code: params.code,
      capturedAt: new Date().toISOString(),
      expiresInMinutes: params.expiresInMinutes,
    });
  }

  getPreview(userId: string): PhoneOtpPreview | null {
    if (!this.isEnabled()) {
      return null;
    }

    return this.previews.get(userId) ?? null;
  }

  clear(): void {
    this.previews.clear();
  }
}
