import type { Express, RequestHandler } from "express";
import { storage } from "../storage/index";
import { isAuthenticated } from "../auth";
import { CATEGORY_EMOJI } from "@shared/schema";
import { suggestCommissionForCity } from "../commission";
import { migrateUsersToSupabase } from "../scripts/migrate-users-to-supabase";
import { sendClubApprovedEmail, sendClubRejectedEmail } from "../email";

export function registerAdminRoutes(
  app: Express,
  isAdmin: RequestHandler,
): void {
  app.get("/api/admin/status", isAuthenticated, async (req: any, res) => {
    const userId = req.user?.claims?.sub;
    const adminEnvId = process.env.ADMIN_USER_ID;
    const isEnvAdmin = !!(adminEnvId && userId === adminEnvId);
    let isDbAdmin = false;
    if (!isEnvAdmin && userId) {
      const user = await storage.getUser(userId);
      isDbAdmin = user?.role === "admin";
    }
    const isCurrentUserAdmin = isEnvAdmin || isDbAdmin;
    res.json({ configured: isCurrentUserAdmin, isCurrentUserAdmin });
  });

  app.post("/api/admin/migrate-to-supabase", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const result = await migrateUsersToSupabase();
      res.json(result);
    } catch (err: any) {
      console.error("Migration error:", err);
      res.status(500).json({ message: "Migration failed", error: err.message });
    }
  });

  app.get("/api/admin/join-requests", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const requests = await storage.getJoinRequests();
      const clubs = await storage.getClubs();
      const clubCreatorMap = new Map(clubs.map(c => [c.id, c.creatorUserId ?? null]));
      const enriched = requests.map(r => ({
        ...r,
        clubCreatorUserId: clubCreatorMap.get(r.clubId) ?? null,
      }));
      res.json(enriched);
    } catch (err) {
      console.error("Error fetching join requests:", err);
      res.status(500).json({ message: "Failed to fetch join requests" });
    }
  });

  app.patch("/api/admin/join-requests/:id/done", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const updated = await storage.markJoinRequestDone(req.params.id as string);
      if (!updated) return res.status(404).json({ message: "Not found" });
      res.json(updated);
    } catch (err) {
      console.error("Error marking join request done:", err);
      res.status(500).json({ message: "Failed to update" });
    }
  });

  app.post("/api/admin/join-requests/:id/approve", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const joinRequest = await storage.getJoinRequest(req.params.id as string);
      if (!joinRequest) return res.status(404).json({ message: "Request not found" });
      const userId = req.user?.claims?.sub;
      const canManage = await storage.isClubManager(joinRequest.clubId, userId);
      if (!canManage) return res.status(403).json({ message: "You can only approve members for clubs you manage" });
      const updated = await storage.approveJoinRequestWithFoundingCheck(req.params.id, joinRequest.clubId);
      if (!updated) return res.status(404).json({ message: "Request not found" });
      if (updated.userId) {
        const club = await storage.getClub(updated.clubId);
        await storage.createNotification({
          userId: updated.userId,
          type: "join_approved",
          title: "Membership Approved!",
          message: `You've been approved to join ${club?.name || updated.clubName}. Welcome aboard!`,
          linkUrl: `/club/${updated.clubId}`,
          isRead: false,
        });
      }
      res.json(updated);
    } catch (err) {
      console.error("Error admin approving join request:", err);
      res.status(500).json({ message: "Failed to approve request" });
    }
  });

  app.post("/api/admin/join-requests/:id/reject", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const request = await storage.getJoinRequest(req.params.id as string);
      if (!request) return res.status(404).json({ message: "Request not found" });
      const userId = req.user?.claims?.sub;
      const canManage = await storage.isClubManager(request.clubId, userId);
      if (!canManage) return res.status(403).json({ message: "You can only reject members for clubs you manage" });
      const updated = await storage.rejectJoinRequest(req.params.id as string);
      if (!updated) return res.status(404).json({ message: "Request not found" });
      if (updated.userId) {
        const club = await storage.getClub(updated.clubId);
        await storage.createNotification({
          userId: updated.userId,
          type: "join_rejected",
          title: "Membership Update",
          message: `Your request to join ${club?.name || updated.clubName} was not approved at this time.`,
          linkUrl: `/club/${updated.clubId}`,
          isRead: false,
        });
      }
      res.json(updated);
    } catch (err) {
      console.error("Error admin rejecting join request:", err);
      res.status(500).json({ message: "Failed to reject request" });
    }
  });

  app.get("/api/admin/clubs", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const clubs = await storage.getClubs();
      res.json(clubs);
    } catch (err) {
      console.error("Error fetching admin clubs:", err);
      res.status(500).json({ message: "Failed to fetch clubs" });
    }
  });

  app.patch("/api/admin/clubs/:id/deactivate", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const clubId = req.params.id as string;
      const updated = await storage.updateClub(clubId, { isActive: false });
      if (!updated) return res.status(404).json({ message: "Club not found" });
      const cancelledRsvps = await storage.cancelFutureRsvpsForClub(clubId);
      const uniqueUsers = new Map<string, string>();
      for (const r of cancelledRsvps) {
        if (r.userId && !uniqueUsers.has(r.userId)) {
          uniqueUsers.set(r.userId, r.eventTitle);
        }
      }
      await Promise.all(
        Array.from(uniqueUsers.entries()).map(([userId]) =>
          storage.createNotification({
            userId,
            type: "club_deactivated",
            title: "Club Deactivated",
            message: `${updated.name} has been deactivated. Your upcoming event registration(s) have been cancelled.`,
            linkUrl: `/explore`,
            isRead: false,
          })
        )
      );
      res.json({ ...updated, cancelledRsvpCount: cancelledRsvps.length, notifiedUserCount: uniqueUsers.size });
    } catch (err) {
      console.error("Error deactivating club:", err);
      res.status(500).json({ message: "Failed to deactivate club" });
    }
  });

  app.get("/api/admin/clubs/:id/reconcile-members", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const updated = await storage.reconcileMemberCount(req.params.id as string);
      if (!updated) return res.status(404).json({ message: "Club not found" });
      res.json({ clubId: req.params.id, memberCount: updated.memberCount });
    } catch (err) {
      console.error("Error reconciling member count:", err);
      res.status(500).json({ message: "Failed to reconcile member count" });
    }
  });

  app.patch("/api/admin/clubs/:id/activate", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const updated = await storage.updateClub(req.params.id as string, { isActive: true });
      if (!updated) return res.status(404).json({ message: "Club not found" });
      res.json(updated);
    } catch (err) {
      console.error("Error activating club:", err);
      res.status(500).json({ message: "Failed to activate club" });
    }
  });

  app.get("/api/admin/analytics", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const analytics = await storage.getAdminAnalytics();
      res.json(analytics);
    } catch (err) {
      console.error("Error fetching admin analytics:", err);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.get("/api/admin/users", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (err) {
      console.error("Error fetching admin users:", err);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  app.patch("/api/admin/users/:id/role", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { role } = req.body;
      if (!role || !["user", "organiser", "admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      const updated = await storage.updateUserRole(req.params.id as string, role);
      if (!updated) return res.status(404).json({ message: "User not found" });
      res.json(updated);
    } catch (err) {
      console.error("Error updating user role:", err);
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  app.get("/api/admin/users/:id/detail", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const detail = await storage.getUserAdminDetail(req.params.id as string);
      res.json(detail);
    } catch (err) {
      console.error("Error fetching user detail:", err);
      res.status(500).json({ message: "Failed to fetch user detail" });
    }
  });

  app.get("/api/admin/events", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const events = await storage.getAllEventsAdmin();
      res.json(events);
    } catch (err) {
      console.error("Error fetching admin events:", err);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  app.delete("/api/admin/events/:eventId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const event = await storage.getEvent(req.params.eventId);
      if (!event) {
        return res.status(404).json({ message: "Event not found" });
      }
      if (event.isCancelled) {
        return res.status(400).json({ message: "Event is already cancelled" });
      }
      await storage.cancelEvent(req.params.eventId);
      res.json({ success: true });
    } catch (err) {
      console.error("Error admin cancelling event:", err);
      res.status(500).json({ message: "Failed to cancel event" });
    }
  });

  app.patch("/api/admin/events/:eventId/restore", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const event = await storage.getEvent(req.params.eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      const updated = await storage.updateEvent(req.params.eventId, { isCancelled: false });
      res.json(updated);
    } catch (err) {
      console.error("Error restoring event:", err);
      res.status(500).json({ message: "Failed to restore event" });
    }
  });

  app.get("/api/admin/activity-feed", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const feed = await storage.getAdminActivityFeed();
      res.json(feed);
    } catch (err) {
      console.error("Error fetching admin activity feed:", err);
      res.status(500).json({ message: "Failed to fetch activity feed" });
    }
  });

  app.get("/api/admin/polls", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const polls = await storage.getAllPollsAdmin();
      res.json(polls);
    } catch (err) {
      console.error("Error fetching admin polls:", err);
      res.status(500).json({ message: "Failed to fetch polls" });
    }
  });

  app.patch("/api/admin/polls/:id/close", isAuthenticated, isAdmin, async (req, res) => {
    try {
      await storage.closePollAdmin(req.params.id as string);
      res.json({ success: true });
    } catch (err) {
      console.error("Error closing poll:", err);
      res.status(500).json({ message: "Failed to close poll" });
    }
  });

  app.post("/api/admin/broadcast", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { title, message, linkUrl } = req.body;
      if (!title || typeof title !== "string" || title.trim().length < 2) {
        return res.status(400).json({ message: "Title is required (min 2 chars)" });
      }
      if (!message || typeof message !== "string" || message.trim().length < 5) {
        return res.status(400).json({ message: "Message is required (min 5 chars)" });
      }
      const sent = await storage.broadcastNotification(title.trim(), message.trim(), linkUrl || undefined);
      res.json({ sent });
    } catch (err) {
      console.error("Error broadcasting notification:", err);
      res.status(500).json({ message: "Failed to send broadcast" });
    }
  });

  app.get("/api/admin/growth", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const growth = await storage.getWeeklyGrowth();
      res.json(growth);
    } catch (err) {
      console.error("Error fetching growth data:", err);
      res.status(500).json({ message: "Failed to fetch growth data" });
    }
  });

  app.patch("/api/admin/clubs/:id/health", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { status, label } = req.body;
      if (!status || !label) return res.status(400).json({ message: "status and label required" });
      await storage.updateClubHealth(req.params.id as string, status, label);
      res.json({ success: true });
    } catch (err) {
      console.error("Error updating club health:", err);
      res.status(500).json({ message: "Failed to update club health" });
    }
  });

  app.get("/api/admin/club-proposals", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const proposals = await storage.getAllClubProposals();
      res.json(proposals);
    } catch (err) {
      console.error("Error fetching admin proposals:", err);
      res.status(500).json({ message: "Failed to fetch proposals" });
    }
  });

  app.get("/api/admin/club-proposals/pending-count", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const count = await storage.getPendingProposalCount();
      res.json({ count });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch count" });
    }
  });

  app.patch("/api/admin/club-proposals/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { status, reviewNote, commissionType, commissionValue, commissionNote } = req.body;
      if (!status || !["approved", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Status must be 'approved' or 'rejected'" });
      }
      const proposal = await storage.getClubProposal(req.params.id);
      if (!proposal) return res.status(404).json({ message: "Proposal not found" });
      if (proposal.status !== "pending") return res.status(400).json({ message: "Proposal already reviewed" });

      if (status === "approved") {
        const emoji = CATEGORY_EMOJI[proposal.category] || "🎯";
        const newClub = await storage.createClub({
          name: proposal.clubName,
          category: proposal.category,
          emoji,
          shortDesc: proposal.shortDesc,
          fullDesc: proposal.shortDesc,
          organizerName: "",
          schedule: proposal.schedule,
          location: proposal.city,
          city: proposal.city,
          vibe: proposal.vibe,
          creatorUserId: proposal.userId,
          memberCount: 0,
          healthStatus: "green",
          healthLabel: "New Club",
          timeOfDay: "morning",
        });

        await storage.generateSlugForClub(newClub.id);

        if (commissionType && commissionValue !== undefined) {
          await storage.updateClubCommission(newClub.id, {
            commissionType,
            commissionValue: Number(commissionValue),
            commissionSetByAdmin: true,
            commissionNote: commissionNote || undefined,
          });
        }

        const proposalUser = await storage.getUser(proposal.userId);
        if (proposalUser) {
          if (proposalUser.role === "user") {
            await storage.updateUserRole(proposal.userId, "organiser");
          }
          if (proposalUser.firstName) {
            await storage.updateClub(newClub.id, { organizerName: proposalUser.firstName });
          }
        }

        await storage.createNotification({
          userId: proposal.userId,
          type: "proposal_approved",
          title: "Club Proposal Approved!",
          message: `Your club "${proposal.clubName}" has been approved! You can now manage it from your organizer dashboard.`,
          linkUrl: "/organizer",
        });

        if (proposalUser?.email) {
          sendClubApprovedEmail(
            proposalUser.email,
            proposalUser.firstName ?? "there",
            proposal.clubName,
            newClub.id,
          ).catch(err => console.error("[email] Club approved email failed:", err));
        }
      } else {
        await storage.createNotification({
          userId: proposal.userId,
          type: "proposal_rejected",
          title: "Club Proposal Update",
          message: reviewNote
            ? `Your proposal for "${proposal.clubName}" was not approved. Note: ${reviewNote}`
            : `Your proposal for "${proposal.clubName}" was not approved at this time.`,
          linkUrl: "/profile",
        });

        const rejectedUser = await storage.getUser(proposal.userId);
        if (rejectedUser?.email) {
          sendClubRejectedEmail(
            rejectedUser.email,
            rejectedUser.firstName ?? "there",
            proposal.clubName,
            reviewNote,
          ).catch(err => console.error("[email] Club rejected email failed:", err));
        }
      }

      const updated = await storage.updateClubProposalStatus(req.params.id, status, reviewNote);
      res.json(updated);
    } catch (err) {
      console.error("Error updating proposal:", err);
      res.status(500).json({ message: "Failed to update proposal" });
    }
  });

  app.patch("/api/admin/clubs/:id/commission", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { commissionType, commissionValue, commissionNote } = req.body;
      if (!commissionType || !["percentage", "fixed"].includes(commissionType)) {
        return res.status(400).json({ message: "commissionType must be 'percentage' or 'fixed'" });
      }
      const value = parseInt(String(commissionValue));
      if (isNaN(value) || value < 0) {
        return res.status(400).json({ message: "commissionValue must be a non-negative number" });
      }
      const updated = await storage.updateClubCommission(String(req.params.id), {
        commissionType,
        commissionValue: value,
        commissionSetByAdmin: true,
        commissionNote: commissionNote?.trim() || undefined,
      });
      if (!updated) return res.status(404).json({ message: "Club not found" });
      res.json(updated);
    } catch (err) {
      console.error("Error updating commission:", err);
      res.status(500).json({ message: "Failed to update commission" });
    }
  });

  app.get("/api/admin/commission/suggest", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const city = req.query.city as string;
      if (!city) return res.status(400).json({ message: "city query param required" });
      const suggestion = suggestCommissionForCity(city);
      res.json(suggestion);
    } catch (err) {
      res.status(500).json({ message: "Failed to get suggestion" });
    }
  });

  app.post("/api/admin/bulk-commission", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { city, commissionType, commissionValue } = req.body;
      if (!city?.trim()) return res.status(400).json({ message: "city is required" });
      if (!commissionType || !["percentage", "fixed"].includes(commissionType)) {
        return res.status(400).json({ message: "commissionType must be 'percentage' or 'fixed'" });
      }
      const value = parseInt(String(commissionValue));
      if (isNaN(value) || value < 0) {
        return res.status(400).json({ message: "commissionValue must be a non-negative number" });
      }
      if (commissionType === "percentage" && value > 100) {
        return res.status(400).json({ message: "Percentage commission cannot exceed 100" });
      }
      const count = await storage.bulkUpdateCommissionByCity(city.trim(), { commissionType, commissionValue: value });
      res.json({ success: true, updatedCount: count, city: city.trim() });
    } catch (err) {
      console.error("Error bulk updating commission:", err);
      res.status(500).json({ message: "Failed to update commission rates" });
    }
  });

  app.patch("/api/admin/events/:eventId/commission", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { commissionType, commissionValue, commissionOverrideNote } = req.body;
      const reset = req.body.reset === true;

      if (reset) {
        const updated = await storage.updateEventCommission(req.params.eventId, { commissionType: null, commissionValue: null, commissionOverrideNote: null });
        if (!updated) return res.status(404).json({ message: "Event not found" });
        return res.json({ success: true, event: updated });
      }

      if (!commissionType || !["percentage", "fixed"].includes(commissionType)) {
        return res.status(400).json({ message: "commissionType must be 'percentage' or 'fixed'" });
      }
      const value = parseInt(String(commissionValue));
      if (isNaN(value) || value < 0) {
        return res.status(400).json({ message: "commissionValue must be a non-negative number" });
      }
      const updated = await storage.updateEventCommission(req.params.eventId, {
        commissionType,
        commissionValue: value,
        commissionOverrideNote: commissionOverrideNote ? String(commissionOverrideNote) : null,
      });
      if (!updated) return res.status(404).json({ message: "Event not found" });
      res.json({ success: true, event: updated });
    } catch (err) {
      console.error("Error updating event commission:", err);
      res.status(500).json({ message: "Failed to update event commission" });
    }
  });

  app.get("/api/admin/webhook-logs", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
      const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit ?? "25"))));
      const status = req.query.status ? String(req.query.status) : undefined;
      const eventType = req.query.eventType ? String(req.query.eventType) : undefined;
      const result = await storage.getWebhookLogs({ page, limit, status, eventType });
      res.json({ ...result, page, limit });
    } catch (err) {
      console.error("Error fetching webhook logs:", err);
      res.status(500).json({ message: "Failed to fetch webhook logs" });
    }
  });

  app.get("/api/admin/payments", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const page = Math.max(1, parseInt(String(req.query.page ?? "1")));
      const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "20"))));
      const status = req.query.status ? String(req.query.status) : undefined;
      const clubId = req.query.clubId ? String(req.query.clubId) : undefined;
      const search = req.query.search ? String(req.query.search).trim() : undefined;
      const fromDate = req.query.fromDate ? String(req.query.fromDate) : undefined;
      const toDate = req.query.toDate ? String(req.query.toDate) : undefined;

      const [stats, txResult] = await Promise.all([
        storage.getAdminPaymentStats(),
        storage.getPlatformTransactions({ status, clubId, search, fromDate, toDate, page, limit }),
      ]);

      res.json({
        ...stats,
        transactions: txResult.transactions,
        total: txResult.total,
        page,
        limit,
      });
    } catch (err) {
      console.error("Error fetching admin payment stats:", err);
      res.status(500).json({ message: "Failed to fetch payment stats" });
    }
  });

  app.get("/api/admin/payments/export", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const search = req.query.search ? String(req.query.search).trim() : undefined;
      const fromDate = req.query.fromDate ? String(req.query.fromDate) : undefined;
      const toDate = req.query.toDate ? String(req.query.toDate) : undefined;

      const { total } = await storage.getPlatformTransactions({ status, search, fromDate, toDate, page: 1, limit: 1 });
      const { transactions } = await storage.getPlatformTransactions({ status, search, fromDate, toDate, page: 1, limit: Math.max(total, 1) });

      const escape = (v: string) => `"${(v ?? "").replace(/"/g, '""')}"`;
      const headers = ["Date", "User", "Event", "Club", "Ticket", "Total (₹)", "Platform Fee (₹)", "Organiser (₹)", "Status", "Payment ID"];
      const rows = transactions.map(tx => [
        new Date(tx.createdAt ?? Date.now()).toLocaleString("en-IN"),
        tx.userName ?? "",
        tx.eventTitle ?? "",
        tx.clubName ?? "",
        tx.ticketTypeName ?? "",
        (tx.totalAmount / 100).toFixed(2),
        (tx.platformFee / 100).toFixed(2),
        (tx.baseAmount / 100).toFixed(2),
        tx.status,
        tx.razorpayPaymentId,
      ]);

      const csv = [headers, ...rows].map(r => r.map(escape).join(",")).join("\n");
      const filename = `tribeup-payments-${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send("\uFEFF" + csv);
    } catch (err) {
      console.error("Error exporting admin payments CSV:", err);
      res.status(500).json({ message: "Failed to export payments" });
    }
  });

  app.get("/api/cities", async (_req, res) => {
    try {
      const cities = await storage.getCities();
      res.json(cities);
    } catch (err) {
      console.error("Error fetching cities:", err);
      res.status(500).json({ message: "Failed to fetch cities" });
    }
  });

  app.get("/api/city-stats", async (_req, res) => {
    try {
      const counts = await storage.getCityClubCounts();
      res.json(counts);
    } catch (err) {
      console.error("Error fetching city stats:", err);
      res.status(500).json({ message: "Failed to fetch city stats" });
    }
  });

  app.get("/api/admin/cities", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const cities = await storage.getAllCitiesAdmin();
      res.json(cities);
    } catch (err) {
      console.error("Error fetching admin cities:", err);
      res.status(500).json({ message: "Failed to fetch cities" });
    }
  });

  app.post("/api/admin/cities", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const { name } = req.body;
      if (!name || typeof name !== "string" || !name.trim()) {
        return res.status(400).json({ message: "City name is required" });
      }
      const city = await storage.addCity(name.trim());
      res.json(city);
    } catch (err: any) {
      console.error("Error adding city:", err);
      res.status(400).json({ message: err.message || "Failed to add city" });
    }
  });

  app.patch("/api/admin/cities/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id as string);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid city id" });
      const { isActive, displayOrder, name } = req.body;
      const patch: { isActive?: boolean; displayOrder?: number; name?: string } = {};
      if (typeof isActive === "boolean") patch.isActive = isActive;
      if (typeof displayOrder === "number") patch.displayOrder = displayOrder;
      if (typeof name === "string" && name.trim()) patch.name = name.trim();
      const updated = await storage.updateCity(id, patch);
      if (!updated) return res.status(404).json({ message: "City not found" });
      res.json(updated);
    } catch (err) {
      console.error("Error updating city:", err);
      res.status(500).json({ message: "Failed to update city" });
    }
  });

  app.delete("/api/admin/cities/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id as string);
      if (isNaN(id)) return res.status(400).json({ message: "Invalid city id" });
      const result = await storage.deleteCity(id);
      if (!result.ok) return res.status(400).json({ message: result.error });
      res.json({ ok: true });
    } catch (err) {
      console.error("Error deleting city:", err);
      res.status(500).json({ message: "Failed to delete city" });
    }
  });

}
