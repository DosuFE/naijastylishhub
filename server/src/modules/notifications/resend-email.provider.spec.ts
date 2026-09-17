import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';

import { ResendEmailProvider } from './resend-email.provider';

const sendMock = jest.fn();

jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: {
      send: sendMock,
    },
  })),
}));

describe('ResendEmailProvider', () => {
  let provider: ResendEmailProvider;
  let errorSpy: jest.SpyInstance;

  beforeEach(async () => {
    sendMock.mockReset();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResendEmailProvider,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'email.resendApiKey') {
                return 're_test_key';
              }

              return undefined;
            }),
          },
        },
      ],
    }).compile();

    provider = module.get(ResendEmailProvider);
    errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    errorSpy.mockRestore();
  });

  it('sends transactional email through Resend', async () => {
    sendMock.mockResolvedValue({ data: { id: 'email_123' }, error: null });

    await provider.sendTransactionalEmail({
      from: 'NaijaStyleHub <no-reply@example.com>',
      to: 'user@example.com',
      subject: 'Verify your NaijaStyleHub email address',
      html: '<p>Verify</p>',
      text: 'Verify',
    });

    expect(sendMock).toHaveBeenCalledWith({
      from: 'NaijaStyleHub <no-reply@example.com>',
      to: ['user@example.com'],
      subject: 'Verify your NaijaStyleHub email address',
      html: '<p>Verify</p>',
      text: 'Verify',
    });
  });

  it('throws and logs safely when Resend returns an error', async () => {
    sendMock.mockResolvedValue({
      data: null,
      error: { name: 'validation_error', message: 'Invalid from address' },
    });

    await expect(
      provider.sendTransactionalEmail({
        from: 'NaijaStyleHub <no-reply@example.com>',
        to: 'user@example.com',
        subject: 'Reset your NaijaStyleHub password',
        html: '<p>Reset</p>',
        text: 'Reset',
      }),
    ).rejects.toThrow('Transactional email delivery failed');

    const loggedOutput = errorSpy.mock.calls.flat().join(' ');
    expect(loggedOutput).not.toContain('re_test_key');
    expect(loggedOutput).toContain('validation_error');
  });
});
