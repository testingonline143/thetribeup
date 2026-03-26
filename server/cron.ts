import cron from "node-cron";
import { storage } from "./storage/index";
import { sendEventReminderEmail } from "./email";

export function startCronJobs(): void {
  // Daily event reminder — fires at 09:00 IST (03:30 UTC)
  cron.schedule("30 3 * * *", async () => {
    console.log("[cron] Running daily event reminder job");
    try {
      const attendees = await storage.getConfirmedRsvpsWithEmailsForTomorrow();
      console.log(`[cron] Sending reminders to ${attendees.length} attendee(s)`);
      for (const a of attendees) {
        if (!a.userEmail) continue;
        await sendEventReminderEmail(
          a.userEmail,
          a.firstName ?? "there",
          a.eventTitle,
          a.startsAt,
          a.location,
          a.clubName,
          a.eventId,
        );
      }
      console.log("[cron] Event reminder job complete");
    } catch (err) {
      console.error("[cron] Event reminder job failed:", err);
    }
  }, { timezone: "UTC" });

  console.log("[cron] Scheduled daily event reminders at 09:00 IST");
}
