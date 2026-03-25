import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

// Use RESEND_FROM_EMAIL in production (requires verified domain in Resend dashboard).
// Falls back to the Resend sandbox address which works without domain verification.
const FROM_ADDRESS = process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  if (!resend) {
    console.log(`[email] RESEND_API_KEY not set — password reset link for ${to}: ${resetUrl}`);
    return;
  }

  const { error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: "Reset your CultFam password",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0A0A0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0A;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:480px;background:#161616;border-radius:24px;padding:40px 32px;border:1px solid #2A2A2A;">
        <tr><td>
          <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#555;">CultFam</p>
          <h1 style="margin:0 0 16px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">Reset your password</h1>
          <p style="margin:0 0 32px;font-size:15px;color:#888;line-height:1.6;">
            We received a request to reset the password for your CultFam account.
            Click the button below to choose a new password. This link expires in <strong style="color:#ccc;">1 hour</strong>.
          </p>
          <a href="${resetUrl}" style="display:inline-block;padding:16px 32px;background:#fff;color:#000;font-size:15px;font-weight:700;text-decoration:none;border-radius:14px;">
            Reset Password
          </a>
          <p style="margin:32px 0 0;font-size:13px;color:#555;line-height:1.6;">
            If you didn't request this, you can safely ignore this email — your password won't change.
          </p>
          <hr style="margin:32px 0;border:none;border-top:1px solid #2A2A2A;">
          <p style="margin:0;font-size:12px;color:#333;">
            Or copy this link into your browser:<br>
            <span style="color:#666;word-break:break-all;">${resetUrl}</span>
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    text: `Reset your CultFam password\n\nClick this link to set a new password (expires in 1 hour):\n${resetUrl}\n\nIf you didn't request this, ignore this email.`,
  });

  if (error) {
    console.error(`[email] Failed to send password reset email to ${to}:`, error);
    throw new Error("Failed to send reset email");
  }
}
