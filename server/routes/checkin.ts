import type { Express } from "express";
import { isAuthenticated } from "../auth/supabase";
import { requireClubManager } from "../middleware";
import { storage } from "../storage";

export function registerCheckinRoutes(
  app: Express,
  requireClubManagerFn: typeof requireClubManager,
) {
  /* QR token check-in — organizer scans attendee QR code
   * Body: { token: string, eventId: string }
   * The token in the QR code is the raw (un-hashed) UUID.
   * We hash it here and look it up against the stored hash.
   */
  app.post("/api/checkin", isAuthenticated, async (req: any, res) => {
    try {
      const { token, eventId } = req.body as { token?: string; eventId?: string };
      if (!token || !eventId) {
        return res.status(400).json({ message: "token and eventId are required" });
      }

      const event = await storage.getEvent(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });

      const userId = req.user.claims.sub;
      const isManager = await storage.isClubManager(event.clubId, userId);
      if (!isManager) {
        return res.status(403).json({ message: "Only club organizers can check in attendees" });
      }

      const rsvp = await storage.checkInByToken(token, eventId);
      if (!rsvp) {
        return res.status(404).json({ message: "No matching RSVP found for this token and event" });
      }
      if (rsvp.checkedIn && rsvp.checkedInAt) {
        return res.status(409).json({
          message: "Already checked in",
          checkedInAt: rsvp.checkedInAt,
          rsvpId: rsvp.id,
        });
      }

      res.json({ success: true, rsvpId: rsvp.id, userId: rsvp.userId, checkedInAt: rsvp.checkedInAt });
    } catch (err) {
      console.error("[checkin] token check-in error:", err);
      res.status(500).json({ message: "Check-in failed" });
    }
  });

  /* Manual check-in by rsvpId — for when QR scan isn't possible
   * Body: { rsvpId: string }
   */
  app.post("/api/checkin/manual", isAuthenticated, async (req: any, res) => {
    try {
      const { rsvpId } = req.body as { rsvpId?: string };
      if (!rsvpId) return res.status(400).json({ message: "rsvpId is required" });

      const existing = await storage.getRsvpById(rsvpId);
      if (!existing) return res.status(404).json({ message: "RSVP not found" });

      const userId = req.user.claims.sub;
      const event = await storage.getEvent(existing.eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });

      const isManager = await storage.isClubManager(event.clubId, userId);
      if (!isManager) {
        return res.status(403).json({ message: "Only club organizers can check in attendees" });
      }

      const rsvp = await storage.manualCheckIn(rsvpId);
      if (!rsvp) return res.status(404).json({ message: "RSVP not found" });

      res.json({ success: true, rsvpId: rsvp.id, userId: rsvp.userId, checkedInAt: rsvp.checkedInAt });
    } catch (err) {
      console.error("[checkin] manual check-in error:", err);
      res.status(500).json({ message: "Manual check-in failed" });
    }
  });

  /* Summary — how many attendees checked in for an event
   * GET /api/events/:id/checkin-summary
   */
  app.get("/api/events/:id/checkin-summary", isAuthenticated, async (req: any, res) => {
    try {
      const eventId = req.params.id;
      const event = await storage.getEvent(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });

      const userId = req.user.claims.sub;
      const isManager = await storage.isClubManager(event.clubId, userId);
      if (!isManager) return res.status(403).json({ message: "Organizer only" });

      const attendees = await storage.getEventAttendees(eventId);
      const total = attendees.length;
      const checkedIn = attendees.filter((a) => (a as any).checkedIn).length;

      res.json({ total, checkedIn, notArrived: total - checkedIn });
    } catch (err) {
      console.error("[checkin] summary error:", err);
      res.status(500).json({ message: "Failed to fetch check-in summary" });
    }
  });
}
