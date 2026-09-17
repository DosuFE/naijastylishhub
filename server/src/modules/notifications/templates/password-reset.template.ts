import { wrapTransactionalEmailHtml } from './transactional-email-layout';

export function buildPasswordResetTemplate(params: {
  firstName: string;
  resetUrl: string;
  expiresInHours: number;
}): { subject: string; text: string; html: string } {
  const subject = 'Reset your NaijaStyleHub password';
  const greeting = params.firstName.trim() || 'there';
  const expiryNotice = `This link expires in ${params.expiresInHours} hour(s).`;
  const footerNotice =
    'If you did not request a password reset, you can safely ignore this email. Your password will stay the same.';

  const text = [
    `Hi ${greeting},`,
    '',
    'We received a request to reset your NaijaStyleHub password.',
    '',
    `Reset your password: ${params.resetUrl}`,
    '',
    expiryNotice,
    '',
    footerNotice,
  ].join('\n');

  const html = wrapTransactionalEmailHtml({
    title: 'Reset your password',
    greeting,
    bodyParagraphs: [
      'We received a request to reset your NaijaStyleHub password.',
      'Use the button below to choose a new password.',
    ],
    actionLabel: 'Reset password',
    actionUrl: params.resetUrl,
    expiryNotice,
    footerNotice,
  });

  return { subject, text, html };
}
