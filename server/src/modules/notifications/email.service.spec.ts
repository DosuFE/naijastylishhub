import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { EmailPreviewStore } from './email-preview.store';
import { EmailService } from './email.service';
import { ResendEmailProvider } from './resend-email.provider';

describe('EmailService (Phase 2.2.7.7)', () => {
  let emailService: EmailService;
  let emailPreviewStore: EmailPreviewStore;
  let resendEmailProvider: { sendTransactionalEmail: jest.Mock };
  let configGet: jest.Mock;
  let logSpy: jest.SpyInstance;
  let errorSpy: jest.SpyInstance;

  beforeEach(async () => {
    resendEmailProvider = {
      sendTransactionalEmail: jest.fn().mockResolvedValue(undefined),
    };
    configGet = jest.fn((key: string, defaultValue?: unknown) => {
      if (key === 'app.environment') {
        return 'test';
      }

      if (key === 'email.emailProvider') {
        return 'preview';
      }

      if (key === 'email.fromAddress') {
        return 'NaijaStyleHub <no-reply@example.com>';
      }

      return defaultValue;
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmailService,
        EmailPreviewStore,
        {
          provide: ResendEmailProvider,
          useValue: resendEmailProvider,
        },
        {
          provide: ConfigService,
          useValue: {
            get: configGet,
          },
        },
      ],
    }).compile();

    emailService = module.get(EmailService);
    emailPreviewStore = module.get(EmailPreviewStore);
    emailPreviewStore.clear();
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    logSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it('queues verification email without logging the token or URL', async () => {
    await emailService.sendVerificationEmail({
      to: 'user@example.com',
      firstName: 'Chidinma',
      verificationUrl:
        'http://localhost:3000/verify-email?token=super-secret-token',
      expiresInHours: 24,
    });

    expect(logSpy).toHaveBeenCalledWith(
      'Verification email queued for user@example.com',
    );

    const loggedOutput = logSpy.mock.calls.flat().join(' ');
    expect(loggedOutput).not.toContain('super-secret-token');
    expect(loggedOutput).not.toContain('verify-email?token=');
    expect(resendEmailProvider.sendTransactionalEmail).not.toHaveBeenCalled();
  });

  it('captures the verification preview in memory for development testing', async () => {
    await emailService.sendVerificationEmail({
      to: 'user@example.com',
      firstName: 'Chidinma',
      verificationUrl: 'http://localhost:3000/verify-email?token=preview-token',
      expiresInHours: 24,
    });

    expect(
      emailPreviewStore.getVerificationPreview('user@example.com')
        ?.verificationUrl,
    ).toContain('preview-token');
  });

  it('queues password reset email without logging the token or URL', async () => {
    await emailService.sendPasswordResetEmail({
      to: 'user@example.com',
      firstName: 'Chidinma',
      resetUrl:
        'http://localhost:3000/reset-password?token=super-secret-reset-token',
      expiresInHours: 1,
    });

    expect(logSpy).toHaveBeenCalledWith(
      'Password reset email queued for user@example.com',
    );

    const loggedOutput = logSpy.mock.calls.flat().join(' ');
    expect(loggedOutput).not.toContain('super-secret-reset-token');
    expect(loggedOutput).not.toContain('reset-password?token=');
    expect(resendEmailProvider.sendTransactionalEmail).not.toHaveBeenCalled();
  });

  it('captures the password reset preview in memory for development testing', async () => {
    await emailService.sendPasswordResetEmail({
      to: 'user@example.com',
      firstName: 'Chidinma',
      resetUrl:
        'http://localhost:3000/reset-password?token=preview-reset-token',
      expiresInHours: 1,
    });

    expect(
      emailPreviewStore.getPasswordResetPreview('user@example.com')?.resetUrl,
    ).toContain('preview-reset-token');
  });

  it('sends verification email through Resend with HTML and plain text', async () => {
    configGet.mockImplementation((key: string, defaultValue?: unknown) => {
      if (key === 'email.emailProvider') {
        return 'resend';
      }

      if (key === 'email.fromAddress') {
        return 'NaijaStyleHub <no-reply@example.com>';
      }

      if (key === 'app.environment') {
        return 'production';
      }

      return defaultValue;
    });

    await emailService.sendVerificationEmail({
      to: 'user@example.com',
      firstName: 'Chidinma',
      verificationUrl:
        'https://app.example.com/verify-email?token=super-secret-token',
      expiresInHours: 24,
    });

    expect(resendEmailProvider.sendTransactionalEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'NaijaStyleHub <no-reply@example.com>',
        to: 'user@example.com',
        subject: 'Verify your NaijaStyleHub email address',
        html: expect.stringContaining('/verify-email?token=super-secret-token'),
        text: expect.stringContaining('/verify-email?token=super-secret-token'),
      }),
    );

    const loggedOutput = [
      ...logSpy.mock.calls.flat(),
      ...errorSpy.mock.calls.flat(),
    ].join(' ');
    expect(loggedOutput).not.toContain('super-secret-token');
  });

  it('sends password reset email through Resend with HTML and plain text', async () => {
    configGet.mockImplementation((key: string, defaultValue?: unknown) => {
      if (key === 'email.emailProvider') {
        return 'resend';
      }

      if (key === 'email.fromAddress') {
        return 'NaijaStyleHub <no-reply@example.com>';
      }

      return defaultValue;
    });

    await emailService.sendPasswordResetEmail({
      to: 'user@example.com',
      firstName: 'Chidinma',
      resetUrl:
        'https://app.example.com/reset-password?token=super-secret-reset-token',
      expiresInHours: 1,
    });

    expect(resendEmailProvider.sendTransactionalEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: 'Reset your NaijaStyleHub password',
        html: expect.stringContaining(
          '/reset-password?token=super-secret-reset-token',
        ),
        text: expect.stringContaining(
          '/reset-password?token=super-secret-reset-token',
        ),
      }),
    );
  });

  it('handles Resend failures without logging tokens or throwing', async () => {
    configGet.mockImplementation((key: string, defaultValue?: unknown) => {
      if (key === 'email.emailProvider') {
        return 'resend';
      }

      if (key === 'email.fromAddress') {
        return 'NaijaStyleHub <no-reply@example.com>';
      }

      return defaultValue;
    });
    resendEmailProvider.sendTransactionalEmail.mockRejectedValue(
      new Error('Resend unavailable'),
    );

    await expect(
      emailService.sendVerificationEmail({
        to: 'user@example.com',
        firstName: 'Chidinma',
        verificationUrl:
          'https://app.example.com/verify-email?token=super-secret-token',
        expiresInHours: 24,
      }),
    ).resolves.toBeUndefined();

    const loggedOutput = errorSpy.mock.calls.flat().join(' ');
    expect(loggedOutput).toContain('operation=verification');
    expect(loggedOutput).not.toContain('super-secret-token');
  });
});
