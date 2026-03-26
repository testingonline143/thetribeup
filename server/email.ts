import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

const FROM_ADDRESS = process.env.RESEND_FROM_EMAIL ?? "onboarding@resend.dev";
const APP_URL = process.env.APP_URL ?? "https://tribeup.replit.app";

function shell(html: string) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0A0A0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0A;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" style="max-width:480px;background:#161616;border-radius:24px;padding:40px 32px;border:1px solid #2A2A2A;">
        <tr><td>
          <p style="margin:0 0 24px;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#555;">TribeUp</p>
          ${html}
          <hr style="margin:32px 0;border:none;border-top:1px solid #2A2A2A;">
          <p style="margin:0;font-size:12px;color:#444;line-height:1.6;">You're receiving this because you have an account on TribeUp. Questions? Reply anytime.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function btn(url: string, label: string) {
  return `<a href="${url}" style="display:inline-block;padding:16px 32px;background:#fff;color:#000;font-size:15px;font-weight:700;text-decoration:none;border-radius:14px;">${label}</a>`;
}

function formatEventDate(startsAt: Date | string): string {
  const d = new Date(startsAt);
  return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}

function formatEventTime(startsAt: Date | string): string {
  const d = new Date(startsAt);
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
}

async function send(to: string, subject: string, html: string, text: string, tag: string): Promise<void> {
  if (!resend) {
    console.log(`[email] RESEND_API_KEY not set — ${tag} for ${to}`);
    return;
  }
  const { error } = await resend.emails.send({ from: FROM_ADDRESS, to, subject, html, text });
  if (error) console.error(`[email] Failed to send ${tag} to ${to}:`, error);
}

export async function sendWelcomeEmail(to: string, firstName: string): Promise<void> {
  const exploreUrl = `${APP_URL}/explore`;
  await send(
    to,
    `Welcome to TribeUp, ${firstName}!`,
    shell(`
      <div style="font-size:36px;margin:0 0 16px;">👋</div>
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">Hey ${firstName}, welcome to TribeUp!</h1>
      <p style="margin:0 0 24px;font-size:15px;color:#888;line-height:1.6;">
        TribeUp is where people in Indian cities find their people — through hobby clubs, regular meetups, and shared interests. There are clubs for hikers, readers, chess players, photographers, and a lot more.
      </p>
      <p style="margin:0 0 32px;font-size:15px;color:#888;line-height:1.6;">
        Explore clubs in your city and join the ones that feel right. No pressure, just good people doing things they love.
      </p>
      ${btn(exploreUrl, "Explore Clubs")}
      <p style="margin:32px 0 0;font-size:13px;color:#555;line-height:1.8;">
        ✦ Find clubs near you<br>
        ✦ RSVP to upcoming events<br>
        ✦ Meet people who share your interests
      </p>
    `),
    `Hey ${firstName},\n\nWelcome to TribeUp!\n\nExplore hobby clubs in your city and join the ones that feel right:\n${exploreUrl}\n\nSee you around!`,
    "welcome email",
  );
}

export async function sendRsvpConfirmationEmail(
  to: string,
  firstName: string,
  eventTitle: string,
  startsAt: Date | string,
  location: string,
  clubName: string,
  eventId: string,
  paid = false,
  amountPaise?: number,
  ticketName?: string,
): Promise<void> {
  const eventUrl = `${APP_URL}/event/${eventId}`;
  const dateStr = formatEventDate(startsAt);
  const timeStr = formatEventTime(startsAt);
  const amountStr = amountPaise ? `₹${(amountPaise / 100).toFixed(0)}` : null;

  await send(
    to,
    paid ? `Payment confirmed — You're in for ${eventTitle}!` : `You're registered for ${eventTitle}!`,
    shell(`
      <div style="font-size:36px;margin:0 0 16px;">${paid ? "🎟️" : "🎉"}</div>
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">${paid ? "Payment confirmed!" : "You're in!"}</h1>
      <p style="margin:0 0 24px;font-size:17px;font-weight:600;color:#C2714F;">${eventTitle}</p>
      <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 32px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #2A2A2A;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Date</span><br>
            <span style="font-size:15px;color:#ccc;font-weight:600;">${dateStr}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #2A2A2A;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Time</span><br>
            <span style="font-size:15px;color:#ccc;font-weight:600;">${timeStr}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #2A2A2A;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Venue</span><br>
            <span style="font-size:15px;color:#ccc;font-weight:600;">${location}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;${paid && amountStr ? "border-bottom:1px solid #2A2A2A;" : ""}">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Club</span><br>
            <span style="font-size:15px;color:#ccc;font-weight:600;">${clubName}</span>
          </td>
        </tr>
        ${paid && amountStr ? `
        <tr>
          <td style="padding:10px 0;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">${ticketName ? "Ticket" : "Amount paid"}</span><br>
            <span style="font-size:15px;color:#C2714F;font-weight:700;">${ticketName ? `${ticketName} · ${amountStr}` : amountStr}</span>
          </td>
        </tr>` : ""}
      </table>
      ${btn(eventUrl, "View Event Details")}
      <p style="margin:24px 0 0;font-size:13px;color:#555;line-height:1.6;">
        See you there, ${firstName}! You can view event details and check for any updates using the button above.
      </p>
    `),
    `${paid ? "Payment confirmed!" : "You're registered!"}\n\n${eventTitle}\nDate: ${dateStr} at ${timeStr}\nVenue: ${location}\nClub: ${clubName}${paid && amountStr ? `\nAmount paid: ${amountStr}` : ""}\n\nView event: ${eventUrl}`,
    "RSVP confirmation email",
  );
}

export async function sendEventReminderEmail(
  to: string,
  firstName: string,
  eventTitle: string,
  startsAt: Date | string,
  location: string,
  clubName: string,
  eventId: string,
): Promise<void> {
  const eventUrl = `${APP_URL}/event/${eventId}`;
  const timeStr = formatEventTime(startsAt);

  await send(
    to,
    `Reminder: ${eventTitle} is tomorrow!`,
    shell(`
      <div style="font-size:36px;margin:0 0 16px;">⏰</div>
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">See you tomorrow, ${firstName}!</h1>
      <p style="margin:0 0 24px;font-size:17px;font-weight:600;color:#C2714F;">${eventTitle}</p>
      <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 32px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #2A2A2A;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">When</span><br>
            <span style="font-size:15px;color:#ccc;font-weight:600;">Tomorrow at ${timeStr}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Where</span><br>
            <span style="font-size:15px;color:#ccc;font-weight:600;">${location}</span>
          </td>
        </tr>
      </table>
      ${btn(eventUrl, "View Event Details")}
      <p style="margin:24px 0 0;font-size:13px;color:#555;line-height:1.6;">
        This is a friendly reminder from ${clubName}. We look forward to seeing you there!
      </p>
    `),
    `Reminder: ${eventTitle} is tomorrow!\n\nHey ${firstName},\n\nJust a heads-up — your event is tomorrow at ${timeStr}.\n\nVenue: ${location}\nOrganised by: ${clubName}\n\nView event details: ${eventUrl}`,
    "event reminder email",
  );
}

export async function sendNewMemberEmail(
  to: string,
  organizerFirstName: string,
  memberName: string,
  clubName: string,
  clubId: string,
): Promise<void> {
  const membersUrl = `${APP_URL}/organizer?club=${clubId}&tab=members`;
  await send(
    to,
    `New member: ${memberName} joined ${clubName}`,
    shell(`
      <div style="font-size:36px;margin:0 0 16px;">🤝</div>
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">New member!</h1>
      <p style="margin:0 0 32px;font-size:15px;color:#888;line-height:1.6;">
        <strong style="color:#ccc;">${memberName}</strong> just joined
        <strong style="color:#C2714F;">${clubName}</strong>. Say hello and keep growing your tribe.
      </p>
      ${btn(membersUrl, "View Members")}
    `),
    `New member: ${memberName} just joined ${clubName}.\n\nView your member list: ${membersUrl}`,
    "new member email",
  );
}

export async function sendPayoutTransferredEmail(
  to: string,
  organizerFirstName: string,
  amountPaise: number,
  eventTitle: string,
  clubId: string,
): Promise<void> {
  const earningsUrl = `${APP_URL}/organizer/earnings?club=${clubId}`;
  const amountStr = `₹${(amountPaise / 100).toFixed(2)}`;
  await send(
    to,
    `Payout confirmed — ${amountStr} from ${eventTitle}`,
    shell(`
      <div style="font-size:36px;margin:0 0 16px;">💰</div>
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">Payout transferred!</h1>
      <p style="margin:0 0 24px;font-size:15px;color:#888;line-height:1.6;">
        Your earnings from <strong style="color:#ccc;">${eventTitle}</strong> have been transferred to your bank account.
      </p>
      <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 32px;">
        <tr>
          <td style="padding:10px 0;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Amount transferred</span><br>
            <span style="font-size:28px;color:#C2714F;font-weight:900;">${amountStr}</span>
          </td>
        </tr>
      </table>
      ${btn(earningsUrl, "View Earnings")}
      <p style="margin:24px 0 0;font-size:13px;color:#555;line-height:1.6;">
        Funds typically arrive in 1–2 business days depending on your bank.
      </p>
    `),
    `Payout confirmed: ${amountStr} from ${eventTitle} has been transferred to your bank account.\n\nView your earnings: ${earningsUrl}`,
    "payout transferred email",
  );
}

export async function sendNewProposalAdminEmail(
  to: string,
  proposerName: string,
  clubName: string,
  category: string,
  city: string,
  description: string,
): Promise<void> {
  const adminUrl = `${APP_URL}/admin`;
  await send(
    to,
    `New club proposal: ${clubName} (${city})`,
    shell(`
      <div style="font-size:36px;margin:0 0 16px;">📋</div>
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">New club proposal</h1>
      <p style="margin:0 0 24px;font-size:15px;color:#888;line-height:1.6;">
        <strong style="color:#ccc;">${proposerName}</strong> submitted a proposal for a new club.
      </p>
      <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 32px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #2A2A2A;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Club Name</span><br>
            <span style="font-size:15px;color:#C2714F;font-weight:700;">${clubName}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #2A2A2A;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Category &amp; City</span><br>
            <span style="font-size:15px;color:#ccc;font-weight:600;">${category} · ${city}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Description</span><br>
            <span style="font-size:14px;color:#888;line-height:1.6;">${description}</span>
          </td>
        </tr>
      </table>
      ${btn(adminUrl, "Review in Admin Panel")}
    `),
    `New club proposal: ${clubName}\nProposed by: ${proposerName}\nCategory: ${category} · City: ${city}\nDescription: ${description}\n\nReview it here: ${adminUrl}`,
    "new proposal admin email",
  );
}

export async function sendOrganizerBookingEmail(
  to: string,
  organizerFirstName: string,
  attendeeName: string,
  eventTitle: string,
  startsAt: Date | string,
  eventId: string,
  clubId: string,
  paid: boolean,
  amountPaise?: number,
  ticketName?: string,
): Promise<void> {
  const attendanceUrl = `${APP_URL}/organizer?club=${clubId}&tab=events`;
  const dateStr = formatEventDate(startsAt);
  const timeStr = formatEventTime(startsAt);
  const amountStr = amountPaise ? `₹${(amountPaise / 100).toFixed(0)}` : null;

  await send(
    to,
    `${paid ? "New ticket sold" : "New RSVP"}: ${attendeeName} for ${eventTitle}`,
    shell(`
      <div style="font-size:36px;margin:0 0 16px;">${paid ? "💳" : "✅"}</div>
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">
        ${paid ? "Ticket sold!" : "New registration!"}
      </h1>
      <p style="margin:0 0 24px;font-size:15px;color:#888;line-height:1.6;">
        <strong style="color:#ccc;">${attendeeName}</strong> just ${paid ? "purchased a ticket for" : "registered for"}
        <strong style="color:#C2714F;">${eventTitle}</strong>.
      </p>
      <table cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 32px;">
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #2A2A2A;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">Date &amp; Time</span><br>
            <span style="font-size:15px;color:#ccc;font-weight:600;">${dateStr} at ${timeStr}</span>
          </td>
        </tr>
        ${paid && amountStr ? `
        <tr>
          <td style="padding:10px 0;">
            <span style="font-size:12px;color:#555;text-transform:uppercase;letter-spacing:0.08em;">${ticketName ? "Ticket" : "Amount"}</span><br>
            <span style="font-size:15px;color:#C2714F;font-weight:700;">${ticketName ? `${ticketName} · ${amountStr}` : amountStr}</span>
          </td>
        </tr>` : ""}
      </table>
      ${btn(attendanceUrl, "View Attendance")}
      <p style="margin:24px 0 0;font-size:13px;color:#555;line-height:1.6;">
        You're receiving this as the organizer of ${eventTitle}.
      </p>
    `),
    `${paid ? "Ticket sold" : "New RSVP"}: ${attendeeName} registered for ${eventTitle}\nDate: ${dateStr} at ${timeStr}${paid && amountStr ? `\nAmount: ${amountStr}` : ""}\n\nView attendance: ${attendanceUrl}`,
    "organizer booking email",
  );
}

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
    html: shell(`
      <div style="font-size:40px;margin:0 0 16px;">🎉</div>
      <h1 style="margin:0 0 8px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">Congratulations, ${firstName}!</h1>
      <p style="margin:0 0 24px;font-size:17px;font-weight:600;color:#C2714F;">${clubName} is now live.</p>
      <p style="margin:0 0 32px;font-size:15px;color:#888;line-height:1.6;">
        Your club has been reviewed and approved by the TribeUp team. You're now an official organizer —
        start setting up your events, inviting members, and building your community.
      </p>
      ${btn(dashboardUrl, "Go to Organizer Dashboard")}
      <p style="margin:32px 0 0;font-size:13px;color:#555;line-height:1.6;">
        Here's what you can do now:<br>
        <span style="color:#666;">✦ Create your first event<br>✦ Customize your club page<br>✦ Share your club with people in your city</span>
      </p>
    `),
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
    html: shell(`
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
      ${btn(`${APP_URL}/explore`, "Explore TribeUp")}
    `),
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
    html: shell(`
      <h1 style="margin:0 0 16px;font-size:26px;font-weight:900;color:#fff;line-height:1.2;">Reset your password</h1>
      <p style="margin:0 0 32px;font-size:15px;color:#888;line-height:1.6;">
        We received a request to reset the password for your TribeUp account.
        Click the button below to choose a new password. This link expires in <strong style="color:#ccc;">1 hour</strong>.
      </p>
      ${btn(resetUrl, "Reset Password")}
      <p style="margin:32px 0 0;font-size:13px;color:#555;line-height:1.6;">
        If you didn't request this, you can safely ignore this email — your password won't change.<br><br>
        Or copy this link into your browser:<br>
        <span style="color:#666;word-break:break-all;">${resetUrl}</span>
      </p>
    `),
    text: `Reset your TribeUp password\n\nClick this link to set a new password (expires in 1 hour):\n${resetUrl}\n\nIf you didn't request this, ignore this email.`,
  });

  if (error) {
    console.error(`[email] Failed to send password reset email to ${to}:`, error);
    throw new Error("Failed to send reset email");
  }
}
