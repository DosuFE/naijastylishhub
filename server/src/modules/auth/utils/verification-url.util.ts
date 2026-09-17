import { ConfigService } from '@nestjs/config';

export function extractVerificationToken(
  verificationUrl: string,
): string | null {
  try {
    return new URL(verificationUrl).searchParams.get('token');
  } catch {
    return null;
  }
}

export function buildApiVerificationUrl(
  configService: ConfigService,
  rawToken: string,
): string {
  const port = configService.get<number>('app.port', 5000);
  const apiPrefix = configService.get<string>('app.apiPrefix', 'api');
  const apiVersion = configService.get<string>('app.apiVersion', '1');

  return `http://localhost:${port}/${apiPrefix}/v${apiVersion}/auth/verify-email?token=${encodeURIComponent(rawToken)}`;
}

export function extractPasswordResetToken(resetUrl: string): string | null {
  try {
    return new URL(resetUrl).searchParams.get('token');
  } catch {
    return null;
  }
}

export function buildApiResetPasswordEndpoint(
  configService: ConfigService,
): string {
  const port = configService.get<number>('app.port', 5000);
  const apiPrefix = configService.get<string>('app.apiPrefix', 'api');
  const apiVersion = configService.get<string>('app.apiVersion', '1');

  return `http://localhost:${port}/${apiPrefix}/v${apiVersion}/auth/reset-password`;
}
