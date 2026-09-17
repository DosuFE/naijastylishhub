import { wrapTransactionalEmailHtml } from './transactional-email-layout';

export function buildEmailVerificationTemplate(params: {
  firstName: string;
  verificationUrl: string;
  expiresInHours: number;
}): { subject: string; text: string; html: string } {
  const subject = 'Verify your NaijaStyleHub email address';
  const greeting = params.firstName.trim() || 'there';
  const expiryNotice = `This link expires in ${params.expiresInHours} hour(s).`;
  const footerNotice =
    'If you did not create a NaijaStyleHub account, you can safely ignore this email.';

  const text = [
    `Hi ${greeting},`,
    '',
    'Welcome to NaijaStyleHub.',
    '',
    'Please verify your email address to complete your account setup and start shopping Nigerian fashion from verified designers.',
    '',
    `Verify your email: ${params.verificationUrl}`,
    '',
    expiryNotice,
    '',
    footerNotice,
  ].join('\n');

  const html = wrapTransactionalEmailHtml({
    title: 'Verify your email address',
    greeting,
    bodyParagraphs: [
      'Welcome to NaijaStyleHub.',
      'Please verify your email address to complete your account setup and start shopping Nigerian fashion from verified designers.',
    ],
    actionLabel: 'Verify email address',
    actionUrl: params.verificationUrl,
    expiryNotice,
    footerNotice,
  });

  return { subject, text, html };
}
