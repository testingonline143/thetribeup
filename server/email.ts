import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

// Use RESEND_FROM_EMAIL in production (requires verified domain in Resend dashboard).
// Falls back to the Resend sandbox address which works without domain verification.
const FROM_ADDRESS = process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";
const APP_URL = process.env.APP_URL ?? "https://tribeup.replit.app";

export async function sendClubApprovedEmail(to: string, firstName: string, clubName: string, clubId: string): Promise<void> {
  const dashboardUrl = `${APP_URL}/organizer`;
  if (!resend) {
    console.log(`[email] RESEND_API_KEY not set — club approved email for ${to}: ${dashboardUrl}`);
    return;
  }

  const { error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: `🎉 Your club "${clubName}" is live on TribeUp!`,
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0A0A0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0A;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:480px;background:#161616;border-radius:24px;padding:40px 32px;border:1px solid #2A2A2A;">
        <tr><td>
          <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#555;">TribeUp</p>
          <div style="font-size:40px;margin:0 0 16px;">🎉</div>
          <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">Congratulations, ${firstName}!</h1>
          <p style="margin:0 0 24px;font-size:17px;font-weight:600;color:#C2714F;">${clubName} is now live.</p>
          <p style="margin:0 0 32px;font-size:15px;color:#888;line-height:1.6;">
            Your club has been reviewed and approved by the TribeUp team. You're now an official organizer —
            start setting up your events, inviting members, and building your community.
          </p>
          <a href="${dashboardUrl}" style="display:inline-block;padding:16px 32px;background:#fff;color:#000;font-size:15px;font-weight:700;text-decoration:none;border-radius:14px;">
            Go to Organizer Dashboard
          </a>
          <p style="margin:32px 0 0;font-size:13px;color:#555;line-height:1.6;">
            Here's what you can do now:<br>
            <span style="color:#666;">✦ Create your first event<br>✦ Customize your club page<br>✦ Share your club with people in your city</span>
          </p>
          <hr style="margin:32px 0;border:none;border-top:1px solid #2A2A2A;">
          <p style="margin:0;font-size:12px;color:#333;">
            Questions? Reply to this email anytime. We're rooting for you.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    text: `Congratulations ${firstName}!\n\n${clubName} has been approved and is now live on TribeUp.\n\nHead to your organizer dashboard to set up your first event:\n${dashboardUrl}\n\nWe're excited to have you as an organizer!`,
  });

  if (error) {
    console.error(`[email] Failed to send club approved email to ${to}:`, error);
  }
}

export async function sendClubRejectedEmail(to: string, firstName: string, clubName: string, reviewNote?: string): Promise<void> {
  if (!resend) {
    console.log(`[email] RESEND_API_KEY not set — club rejected email for ${to}`);
    return;
  }

  const { error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: `Update on your TribeUp club proposal — ${clubName}`,
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0A0A0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0A;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:480px;background:#161616;border-radius:24px;padding:40px 32px;border:1px solid #2A2A2A;">
        <tr><td>
          <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#555;">TribeUp</p>
          <h1 style="margin:0 0 16px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">Hi ${firstName}, an update on your proposal</h1>
          <p style="margin:0 0 16px;font-size:15px;color:#888;line-height:1.6;">
            Thank you for submitting <strong style="color:#ccc;">${clubName}</strong> to TribeUp. After review, we weren't able to approve it at this time.
          </p>
          ${reviewNote ? `<div style="background:#1E1E1E;border-left:3px solid #C2714F;padding:16px;border-radius:8px;margin:0 0 24px;">
            <p style="margin:0;font-size:14px;color:#aaa;line-height:1.6;"><strong style="color:#ccc;">Reviewer note:</strong><br>${reviewNote}</p>
          </div>` : ""}
          <p style="margin:0 0 32px;font-size:15px;color:#888;line-height:1.6;">
            You're welcome to refine your proposal and reapply. We review every submission carefully and want to see great clubs on the platform.
          </p>
          <a href="${APP_URL}/explore" style="display:inline-block;padding:16px 32px;background:#fff;color:#000;font-size:15px;font-weight:700;text-decoration:none;border-radius:14px;">
            Explore TribeUp
          </a>
          <hr style="margin:32px 0;border:none;border-top:1px solid #2A2A2A;">
          <p style="margin:0;font-size:12px;color:#333;">
            Reply to this email if you have questions about the decision.
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
    text: `Hi ${firstName},\n\nThank you for submitting "${clubName}" to TribeUp.\n\nAfter review, we weren't able to approve it at this time.${reviewNote ? `\n\nReviewer note: ${reviewNote}` : ""}\n\nYou're welcome to refine your proposal and reapply. Reply to this email with any questions.`,
  });

  if (error) {
    console.error(`[email] Failed to send club rejected email to ${to}:`, error);
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  if (!resend) {
    console.log(`[email] RESEND_API_KEY not set — password reset link for ${to}: ${resetUrl}`);
    return;
  }

  const { error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: "Reset your TribeUp password",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0A0A0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0A;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:480px;background:#161616;border-radius:24px;padding:40px 32px;border:1px solid #2A2A2A;">
        <tr><td>
          <p style="margin:0 0 8px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#555;">TribeUp</p>
          <h1 style="margin:0 0 16px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">Reset your password</h1>
          <p style="margin:0 0 32px;font-size:15px;color:#888;line-height:1.6;">
            We received a request to reset the password for your TribeUp account.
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
    text: `Reset your TribeUp password\n\nClick this link to set a new password (expires in 1 hour):\n${resetUrl}\n\nIf you didn't request this, ignore this email.`,
  });

  if (error) {
    console.error(`[email] Failed to send password reset email to ${to}:`, error);
    throw new Error("Failed to send reset email");
  }
}
