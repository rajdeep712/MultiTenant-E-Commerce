export const passwordResetEmailTemplate = (resetLink: string, name: string, context: {
  requestedAt: string;
  browser: string;
  os: string;
  device: string;
  location: string;
  ipAddress: string;
}): string => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#FAFDF8; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FAFDF8; padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background-color:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(4,59,59,0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background-color:#043b3b; padding:28px 32px; text-align:center;">
              <table cellpadding="0" cellspacing="0" style="margin:0 auto;">
                <tr>
                  <td style="background-color:#2dc088; width:36px; height:36px; border-radius:10px; text-align:center; vertical-align:middle;">
                    <span style="color:#043b3b; font-size:18px; font-weight:700;">M</span>
                  </td>
                  <td style="padding-left:12px;">
                    <span style="color:#ffffff; font-size:20px; font-weight:600; letter-spacing:-0.5px;">Marketly</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 32px 24px;">
              <h1 style="margin:0 0 8px; color:#043b3b; font-size:22px; font-weight:700;">
                Reset Your Password
              </h1>
              <p style="margin:0 0 24px; color:#6d9d87; font-size:14px; line-height:1.5;">
                Hi <strong style="color:#224c44;">${name}</strong>, we received a request to reset your Marketly account password. Click the button below to set a new password:
              </p>

              <!-- Reset Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0 24px;">
                    <a href="${resetLink}" style="display:inline-block; background-color:#2dc088; color:#043b3b; font-size:15px; font-weight:700; text-decoration:none; padding:14px 36px; border-radius:10px; letter-spacing:-0.3px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 12px; color:#6d9d87; font-size:12px; text-align:center;">
                This link expires in <strong style="color:#224c44;">30 minutes</strong>. After that, you'll need to request a new one.
              </p>

              <!-- Fallback Link -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5faf5; border-radius:8px; border:1px solid #e0ebe4;">
                <tr>
                  <td style="padding:12px 16px;">
                    <p style="margin:0 0 4px; color:#6d9d87; font-size:11px;">If the button doesn't work, copy and paste this link:</p>
                    <p style="margin:0; color:#224c44; font-size:11px; word-break:break-all; font-family:'Courier New',monospace;">
                      ${resetLink}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td style="padding:0 32px;">
              <hr style="border:none; border-top:1px solid #e0ebe4; margin:0;">
            </td>
          </tr>

          <!-- Request Details -->
          <tr>
            <td style="padding:24px 32px;">
              <p style="margin:0 0 12px; color:#043b3b; font-size:13px; font-weight:600;">Request Details</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="font-size:12px; color:#224c44;">
                <tr>
                  <td style="padding:6px 0; color:#6d9d87; width:120px;">Requested at</td>
                  <td style="padding:6px 0; font-weight:500;">${context.requestedAt}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0; color:#6d9d87;">Browser</td>
                  <td style="padding:6px 0; font-weight:500;">${context.browser}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0; color:#6d9d87;">Operating System</td>
                  <td style="padding:6px 0; font-weight:500;">${context.os}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0; color:#6d9d87;">Device</td>
                  <td style="padding:6px 0; font-weight:500;">${context.device}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0; color:#6d9d87;">Location</td>
                  <td style="padding:6px 0; font-weight:500;">${context.location}</td>
                </tr>
                <tr>
                  <td style="padding:6px 0; color:#6d9d87;">IP Address</td>
                  <td style="padding:6px 0; font-weight:500; font-family:'Courier New',monospace;">${context.ipAddress}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Security Notice -->
          <tr>
            <td style="padding:0 32px 28px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f7f0; border-radius:10px; border:1px solid #e0ebe4;">
                <tr>
                  <td style="padding:14px 16px;">
                    <p style="margin:0; color:#224c44; font-size:11px; line-height:1.5;">
                      🔒 <strong>Security notice:</strong> If you didn't request a password reset, please ignore this email. Your password will remain unchanged, and no action is needed.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f0f7f0; padding:20px 32px; text-align:center; border-top:1px solid #e0ebe4;">
              <p style="margin:0 0 4px; color:#6d9d87; font-size:11px;">
                © ${new Date().getFullYear()} Marketly. All rights reserved.
              </p>
              <p style="margin:0; color:#6d9d87; font-size:11px;">
                Multi-vendor marketplace — <a href="#" style="color:#2dc088; text-decoration:none;">marketly.com</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}