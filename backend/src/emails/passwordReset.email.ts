export const passwordResetEmailTemplate = (
  resetLink: string,
  name: string,
  context: {
    requestedAt: string;
    browser: string;
    os: string;
    device: string;
    location: string;
    ipAddress: string;
  },
): string => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0; padding:0; background-color:#f9f9f8; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f9f9f8; padding:48px 20px;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background-color:#ffffff; border-radius:12px; overflow:hidden; border:1px solid #e8e5e0;">
          
          <!-- Header -->
          <tr>
            <td style="background-color:#0b0805; padding:24px 32px;">
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="https://marketly.shop/icon.svg" alt="M" width="28" height="28" style="display:block; border-radius:6px;" />
                  </td>
                  <td style="padding-left:10px; vertical-align:middle;">
                    <span style="color:#f9f9f8; font-size:18px; font-weight:700; letter-spacing:-0.5px;">Marketly</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px 32px 24px;">
              <h1 style="margin:0 0 6px; color:#0b0805; font-size:20px; font-weight:700; letter-spacing:-0.3px;">
                Reset Your Password
              </h1>
              <p style="margin:0 0 24px; color:#60564c; font-size:14px; line-height:1.6;">
                Hi <strong style="color:#0b0805;">${name}</strong>, we received a request to reset your password. Click below to choose a new one:
              </p>

              <!-- Reset Button -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:4px 0 20px;">
                    <a href="${resetLink}" style="display:inline-block; background-color:#0b0805; color:#f9f9f8; font-size:14px; font-weight:600; text-decoration:none; padding:12px 32px; border-radius:8px; letter-spacing:-0.2px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>

              <p style="margin:0 0 16px; color:#60564c; font-size:12px; text-align:center; line-height:1.5;">
                This link expires in <strong style="color:#0b0805;">30 minutes</strong>.
              </p>

              <!-- Fallback Link -->
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f3; border-radius:8px; border:1px solid #e8e5e0;">
                <tr>
                  <td style="padding:12px 14px;">
                    <p style="margin:0 0 4px; color:#60564c; font-size:11px;">If the button doesn't work, copy this link:</p>
                    <p style="margin:0; color:#0b0805; font-size:10px; word-break:break-all; font-family:'Courier New',monospace; line-height:1.4;">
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
              <hr style="border:none; border-top:1px solid #e8e5e0; margin:0;">
            </td>
          </tr>

          <!-- Request Details -->
          <tr>
            <td style="padding:20px 32px;">
              <p style="margin:0 0 10px; color:#0b0805; font-size:12px; font-weight:600; text-transform:uppercase; letter-spacing:0.5px;">Request Details</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="font-size:12px; color:#0b0805;">
                <tr>
                  <td style="padding:5px 0; color:#60564c; width:110px;">Requested</td>
                  <td style="padding:5px 0;">${context.requestedAt}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0; color:#60564c;">Browser</td>
                  <td style="padding:5px 0;">${context.browser}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0; color:#60564c;">OS</td>
                  <td style="padding:5px 0;">${context.os}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0; color:#60564c;">Device</td>
                  <td style="padding:5px 0;">${context.device}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0; color:#60564c;">Location</td>
                  <td style="padding:5px 0;">${context.location}</td>
                </tr>
                <tr>
                  <td style="padding:5px 0; color:#60564c;">IP</td>
                  <td style="padding:5px 0; font-family:'Courier New',monospace; font-size:11px;">${context.ipAddress}</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Security Notice -->
          <tr>
            <td style="padding:0 32px 24px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f3; border-radius:8px; border:1px solid #e8e5e0;">
                <tr>
                  <td style="padding:12px 14px;">
                    <p style="margin:0; color:#60564c; font-size:11px; line-height:1.5;">
                      🔒 If you didn't request a password reset, ignore this email. Your password will stay the same.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#f4f4f3; padding:18px 32px; text-align:center; border-top:1px solid #e8e5e0;">
              <p style="margin:0 0 3px; color:#60564c; font-size:11px;">
                &copy; ${new Date().getFullYear()} Marketly. All rights reserved.
              </p>
              <p style="margin:0; color:#60564c; font-size:11px;">
                <a href="https://marketly.shop" style="color:#0b0805; text-decoration:none; font-weight:500;">marketly.shop</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
};
