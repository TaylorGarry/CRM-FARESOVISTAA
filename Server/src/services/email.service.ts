import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  cc?: string;
}

export const sendEmail = async (options: EmailOptions): Promise<boolean> => {
  try {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
      throw new Error('SMTP_HOST, SMTP_USER and SMTP_PASS are required');
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    const result = await transporter.sendMail({
      from: user,
      to: options.to,
      cc: options.cc,
      subject: options.subject,
      html: options.html,
    });
    const accepted = (result.accepted || []).map((recipient: string | { address?: string }) =>
      typeof recipient === 'string' ? recipient.toLowerCase() : String(recipient.address || '').toLowerCase()
    );
    const rejected = (result.rejected || []).map((recipient: string | { address?: string }) =>
      typeof recipient === 'string' ? recipient.toLowerCase() : String(recipient.address || '').toLowerCase()
    );
    const target = options.to.trim().toLowerCase();
    return accepted.includes(target) && !rejected.includes(target);
  } catch (error) {
    console.error('Email sending failed:', error);
    return false;
  }
};

// PHP: Exact email HTML from forgot_password.php
export const buildResetEmail = (email: string, code: string, link: string): string => {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<meta name="x-apple-disable-message-reformatting" />
<title>Reset Your Password</title>
<!--[if mso]>
<style>
  table, td { font-family: Arial, Helvetica, sans-serif !important; }
</style>
<![endif]-->
</head>
<body style="margin:0; padding:0; background-color:#eef1f6; font-family:Arial, Helvetica, sans-serif; color:#333333; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%;">
  <!-- Preheader (hidden preview text) -->
  <div style="display:none; max-height:0; overflow:hidden; mso-hide:all;">
    Your password reset code is ${code}. It expires in 15 minutes.
  </div>

  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#eef1f6;">
    <tr>
      <td align="center" style="padding:24px 12px;">

        <!-- Card -->
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px; width:100%; background-color:#ffffff; border-radius:8px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.06);">

          <!-- Header -->
          <tr>
            <td align="left" style="background-color:#033763; padding:18px 28px;">
              <a href="https://softwarexprtsservices.online/PFB_CRM" target="_blank" style="text-decoration:none;">
                <img src="http://visastation.in/img/logo-images/4logo.png" height="40" alt="PFB CRM" style="display:block; border:0; outline:none;" />
              </a>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 36px 8px 36px;">
              <h1 style="margin:0 0 12px 0; font-size:22px; line-height:1.3; color:#033763; font-weight:600;">
                Reset your password
              </h1>
              <p style="margin:0 0 20px 0; font-size:15px; line-height:1.6; color:#4a4a4a;">
                Hi there, we received a request to reset the password for
                <strong style="color:#1a1a1a;">${email}</strong>.
                Use the one-time code below to continue.
              </p>

              <!-- OTP box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="padding:10px 0 6px 0;">
                    <div style="display:inline-block; padding:14px 28px; background-color:#f0f5fb; border:1px dashed #b8cbe0; border-radius:6px; font-size:28px; letter-spacing:6px; font-weight:700; color:#033763; font-family:'Courier New', Courier, monospace;">
                      ${code}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:4px 0 24px 0;">
                    <span style="font-size:12px; color:#8a8a8a;">One-time password &middot; expires in 15 minutes</span>
                  </td>
                </tr>
              </table>

              <!-- Divider -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td style="border-top:1px solid #e6e6e6; padding:0;"></td>
                </tr>
              </table>

              <p style="margin:24px 0 16px 0; font-size:15px; line-height:1.6; color:#4a4a4a;">
                Prefer to reset via a secure link? Click the button below.
              </p>

              <!-- CTA button -->
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center" bgcolor="#033763" style="border-radius:6px;">
                    <a href="${link}" target="_blank"
                       style="display:inline-block; padding:12px 28px; font-size:15px; font-weight:600; color:#ffffff; text-decoration:none; border-radius:6px; background-color:#033763;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Fallback link -->
              <p style="margin:0 0 8px 0; font-size:12px; line-height:1.6; color:#8a8a8a;">
                If the button doesn't work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 28px 0; font-size:12px; line-height:1.6; word-break:break-all; color:#033763;">
                <a href="${link}" target="_blank" style="color:#033763; text-decoration:underline;">${link}</a>
              </p>

              <!-- Security note -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#fafafa; border:1px solid #ececec; border-radius:6px;">
                <tr>
                  <td style="padding:14px 16px; font-size:12px; line-height:1.6; color:#666666;">
                    <strong style="color:#444444;">Didn't request this?</strong>
                    You can safely ignore this email — your password won't change until you use the code or link above.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:28px 36px 32px 36px; border-top:1px solid #eeeeee;">
              <p style="margin:0 0 4px 0; font-size:12px; line-height:1.6; color:#8a8a8a;">
                Need help? Contact our support team.
              </p>
              <p style="margin:0; font-size:12px; line-height:1.6; color:#8a8a8a;">
                &copy; ${new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric' }).format(new Date())} PFB CRM. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
        <!-- /Card -->

        <!-- Compliance line -->
        <p style="margin:16px 0 0 0; font-size:11px; line-height:1.5; color:#9aa3ad; text-align:center;">
          This is a transactional email sent because a password reset was requested for this address.
        </p>

      </td>
    </tr>
  </table>
</body>
</html>`;
};
