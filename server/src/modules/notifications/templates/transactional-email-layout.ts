export function wrapTransactionalEmailHtml(params: {
  title: string;
  greeting: string;
  bodyParagraphs: string[];
  actionLabel: string;
  actionUrl: string;
  expiryNotice: string;
  footerNotice: string;
}): string {
  const bodyHtml = params.bodyParagraphs
    .map((paragraph) => `<p>${paragraph}</p>`)
    .join('\n');

  return `
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background:#faf5ff;font-family:Arial,sans-serif;color:#1e1b4b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#faf5ff;padding:24px 0;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border:1px solid #ddd6fe;border-radius:12px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#7c3aed;">NaijaStyleHub</p>
                <h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;color:#5b21b6;">${params.title}</h1>
                <p style="margin:0 0 16px;font-size:16px;line-height:1.5;">Hi ${params.greeting},</p>
                ${bodyHtml}
                <p style="margin:24px 0;">
                  <a href="${params.actionUrl}" style="display:inline-block;background:#7c3aed;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px;">${params.actionLabel}</a>
                </p>
                <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#4338ca;">${params.expiryNotice}</p>
                <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#4338ca;">If the button does not work, copy and paste this link into your browser:</p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.5;word-break:break-all;"><a href="${params.actionUrl}" style="color:#7c3aed;">${params.actionUrl}</a></p>
                <p style="margin:0;font-size:13px;line-height:1.5;color:#6b7280;">${params.footerNotice}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();
}
