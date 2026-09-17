import { buildEmailVerificationTemplate } from './email-verification.template';
import { buildPasswordResetTemplate } from './password-reset.template';

describe('transactional email templates', () => {
  it('builds verification HTML and plain text with FRONTEND_URL route', () => {
    const template = buildEmailVerificationTemplate({
      firstName: 'Ada',
      verificationUrl:
        'https://app.example.com/verify-email?token=raw-verification-token',
      expiresInHours: 24,
    });

    expect(template.subject).toContain('NaijaStyleHub');
    expect(template.text).toContain(
      '/verify-email?token=raw-verification-token',
    );
    expect(template.html).toContain(
      '/verify-email?token=raw-verification-token',
    );
    expect(template.html).toContain('Verify email address');
    expect(template.text).toContain('24 hour(s)');
  });

  it('builds password reset HTML and plain text with FRONTEND_URL route', () => {
    const template = buildPasswordResetTemplate({
      firstName: 'Ada',
      resetUrl: 'https://app.example.com/reset-password?token=raw-reset-token',
      expiresInHours: 1,
    });

    expect(template.subject).toContain('NaijaStyleHub');
    expect(template.text).toContain('/reset-password?token=raw-reset-token');
    expect(template.html).toContain('/reset-password?token=raw-reset-token');
    expect(template.html).toContain('Reset password');
    expect(template.text).toContain('safely ignore this email');
  });
});
