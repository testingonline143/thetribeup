import type { Express, RequestHandler } from "express";
import crypto from "crypto";
import { storage } from "../storage/index";
import { isAuthenticated } from "../auth";
import { sendRsvpConfirmationEmail, sendOrganizerBookingEmail, sendPayoutTransferredEmail } from "../email";
import { writeRateLimiter } from "../middleware";
import { hashCheckinToken } from "../auth/tokenUtils";
import {
  razorpay,
  getRazorpayKeyId,
  createRazorpayOrder,
  createRazorpayContact,
  createRazorpayFundAccount,
  createRouteTransfer,
  fetchRazorpayPayment,
  fetchRazorpayOrder,
  isTestMode,
} from "../razorpay";
import { calculateCommission } from "../commission";
import type { RazorpayOrderEntity } from "../razorpay";

async function attemptRouteTransfer(paymentId: string, baseAmountPaise: number, fundAccountId: string): Promise<string> {
  return createRouteTransfer(paymentId, [{ account: fundAccountId, amount: baseAmountPaise, currency: "INR" }]);
}

export function registerPaymentRoutes(
  app: Express,
  isAdmin: RequestHandler,
  requireClubManager: (param?: string) => RequestHandler,
): void {
  app.post("/api/payments/create-order", isAuthenticated, writeRateLimiter, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { eventId, ticketTypeId } = req.body;
      if (!eventId) return res.status(400).json({ message: "eventId required" });

      const event = await storage.getEvent(eventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.isCancelled) return res.status(400).json({ message: "This event has been cancelled and is no longer accepting bookings." });
      const club = await storage.getClub(event.clubId);
      if (!club) return res.status(404).json({ message: "Club not found" });

      const isManager = await storage.isClubManager(club.id, userId);
      if (!isManager) {
        const isMember = await storage.hasUserJoinedClub(event.clubId, userId);
        if (!isMember) {
          await storage.autoJoinClub(event.clubId, userId);
        }
      }

      const existingRsvp = await storage.getUserRsvp(eventId, userId);
      if (existingRsvp && (existingRsvp.status === "going" || existingRsvp.status === "waitlisted")) {
        return res.status(409).json({ message: "You are already registered for this event" });
      }

      const tickets = await storage.getEventTicketTypes(event.id);
      if (tickets.length === 0) return res.json({ free: true });

      const ticket = ticketTypeId ? tickets.find(t => t.id === parseInt(String(ticketTypeId)) && t.isActive) : tickets.filter(t => t.isActive)[0];
      if (!ticket) return res.status(404).json({ message: "Ticket type not found" });

      if (ticket.price === 0) return res.json({ free: true, ticketTypeId: ticket.id, ticketTypeName: ticket.name });

      if (!razorpay) {
        return res.status(503).json({ error: "Payments not configured", message: "Online payments coming soon — contact the organiser directly" });
      }

      const baseAmountPaise = ticket.price * 100;
      const breakdown = calculateCommission(baseAmountPaise, club);

      const order = await createRazorpayOrder({
        amount: breakdown.totalAmount,
        currency: "INR",
        notes: { eventId, ticketTypeId: String(ticket.id), userId, clubId: club.id },
      });

      res.json({
        orderId: order.id,
        amount: breakdown.totalAmount,
        baseAmount: breakdown.baseAmount,
        platformFee: breakdown.platformFee,
        currency: "INR",
        keyId: getRazorpayKeyId(),
        isTestMode,
        ticketTypeId: ticket.id,
        ticketTypeName: ticket.name,
        eventTitle: event.title,
        clubName: club.name,
      });
    } catch (err) {
      console.error("Error creating Razorpay order:", err);
      res.status(500).json({ message: "Failed to create payment order" });
    }
  });

  app.post("/api/payments/verify", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { razorpayOrderId, razorpayPaymentId, razorpaySignature, eventId: reqEventId, ticketTypeId: reqTicketTypeId, formResponses } = req.body;

      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return res.status(400).json({ message: "Missing required payment fields" });
      }

      const secret = process.env.RAZORPAY_KEY_SECRET;
      if (!secret) return res.status(503).json({ message: "Payments not configured" });

      const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(`${razorpayOrderId}|${razorpayPaymentId}`)
        .digest("hex");

      if (expectedSignature !== razorpaySignature) {
        return res.status(400).json({ message: "Payment verification failed — invalid signature" });
      }

      const existingTxByPayment = await storage.getPlatformTransactionByPaymentId(razorpayPaymentId);
      if (existingTxByPayment) {
        const existingRsvp = await storage.getRsvpById(existingTxByPayment.rsvpId ?? "");
        return res.json({ success: true, rsvp: existingRsvp, alreadyRsvpd: true, transaction: existingTxByPayment });
      }

      if (!razorpay) return res.status(503).json({ message: "Payments not configured" });

      let rzpPayment;
      try {
        rzpPayment = await fetchRazorpayPayment(razorpayPaymentId);
      } catch {
        return res.status(400).json({ message: "Could not verify payment with Razorpay" });
      }

      if (!rzpPayment || rzpPayment.status !== "captured") {
        return res.status(400).json({ message: "Payment not captured" });
      }
      if (rzpPayment.order_id !== razorpayOrderId) {
        return res.status(400).json({ message: "Payment/order mismatch" });
      }

      let rzpOrder: RazorpayOrderEntity;
      try {
        rzpOrder = await fetchRazorpayOrder(razorpayOrderId);
      } catch {
        return res.status(400).json({ message: "Could not fetch order from Razorpay" });
      }

      const notes = rzpOrder.notes ?? {};
      const orderEventId = notes.eventId ?? reqEventId;
      const orderUserId = notes.userId;
      const orderTicketTypeId = notes.ticketTypeId ? parseInt(notes.ticketTypeId) : null;

      if (orderUserId && orderUserId !== userId) {
        return res.status(403).json({ message: "Payment was made by a different user" });
      }

      if (!orderEventId) return res.status(400).json({ message: "Event not found in order" });

      const event = await storage.getEvent(orderEventId);
      if (!event) return res.status(404).json({ message: "Event not found" });
      if (event.isCancelled) return res.status(400).json({ message: "This event has been cancelled. Payment cannot be processed." });
      const club = await storage.getClub(event.clubId);
      if (!club) return res.status(404).json({ message: "Club not found" });

      const tickets = await storage.getEventTicketTypes(event.id);
      const ticket = orderTicketTypeId ? tickets.find(t => t.id === orderTicketTypeId) : null;

      const baseAmountPaise = ticket ? ticket.price * 100 : 0;
      const breakdown = calculateCommission(baseAmountPaise, club);

      if (rzpOrder.amount !== breakdown.totalAmount) {
        console.error(`[verify] Amount mismatch: order=${rzpOrder.amount} expected=${breakdown.totalAmount}`);
        return res.status(400).json({ message: "Payment amount does not match expected ticket price" });
      }

      const existingRsvp = await storage.getUserRsvp(event.id, userId);
      if (existingRsvp && (existingRsvp.status === "going" || existingRsvp.status === "waitlisted")) {
        const existingTx = await storage.getPlatformTransactionByRsvpId(existingRsvp.id);
        return res.json({ success: true, rsvp: existingRsvp, alreadyRsvpd: true, transaction: existingTx });
      }

      const rsvpCount = await storage.getRsvpCount(event.id);
      const rsvpStatus = rsvpCount >= event.maxCapacity ? "waitlisted" : "going";
      const rawToken1 = crypto.randomUUID();

      const { rsvp: rsvpCreated, transaction: tx } = await storage.atomicCreateRsvpAndTransaction(
        {
          eventId: event.id,
          userId,
          status: rsvpStatus,
          ticketTypeId: ticket?.id,
          ticketTypeName: ticket?.name,
          razorpayOrderId,
          razorpayPaymentId,
          paymentStatus: "paid",
        },
        (rsvpId) => ({
          eventId: event.id,
          rsvpId,
          clubId: club.id,
          userId,
          razorpayOrderId,
          razorpayPaymentId,
          totalAmount: breakdown.totalAmount,
          baseAmount: breakdown.baseAmount,
          platformFee: breakdown.platformFee,
          currency: "INR",
          status: "pending",
        }),
      );
      const rsvp = { ...rsvpCreated, checkinToken: rawToken1 };

      const rawFormResponses: { questionId: string; answer: string }[] = formResponses ?? [];
      if (rawFormResponses.length > 0) {
        const validQuestions = await storage.getEventFormQuestions(event.id);
        const validIds = new Set(validQuestions.map(q => q.id));
        const cleaned = rawFormResponses
          .filter(r => validIds.has(r.questionId))
          .map(r => ({ questionId: r.questionId, answer: String(r.answer ?? "").trim().slice(0, 1000) }));
        if (cleaned.length > 0) await storage.saveEventFormResponses(event.id, userId, cleaned);
      }

      let transferStatus = "pending";
      let transferId: string | undefined;
      if (club.razorpayFundAccountId && club.payoutsEnabled) {
        try {
          transferId = await attemptRouteTransfer(razorpayPaymentId, breakdown.baseAmount, club.razorpayFundAccountId);
          transferStatus = "transferred";
        } catch (transferErr) {
          console.error("Route transfer failed:", transferErr);
          transferStatus = "failed";
        }
      }

      await storage.updatePlatformTransaction(tx.id, {
        status: transferStatus as "pending" | "transferred" | "failed",
        razorpayTransferId: transferId,
      });

      const eventDate = new Date(event.startsAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      await storage.createNotification({
        userId,
        type: "rsvp_confirmed",
        title: "Payment Successful — You're in!",
        message: `Payment confirmed for ${event.title} on ${eventDate}. Your ticket is ready!`,
        linkUrl: `/event/${event.id}`,
        isRead: false,
      });

      storage.getUser(userId).then(u => {
        if (u?.email) {
          sendRsvpConfirmationEmail(
            u.email,
            u.firstName ?? "there",
            event.title,
            event.startsAt,
            event.locationText ?? "",
            club.name,
            event.id,
            true,
            ticket ? ticket.price * 100 : undefined,
            ticket?.name,
          ).catch(e => console.error("[email] payment confirmation error:", e));
        }
      }).catch(() => {});

      if (club.creatorUserId && club.creatorUserId !== userId) {
        Promise.all([storage.getUser(club.creatorUserId), storage.getUser(userId)])
          .then(([organizer, attendee]) => {
            if (organizer?.email) {
              sendOrganizerBookingEmail(
                organizer.email,
                organizer.firstName ?? "there",
                `${attendee?.firstName ?? "Someone"}${attendee?.lastName ? " " + attendee.lastName : ""}`.trim(),
                event.title,
                event.startsAt,
                event.id,
                club.id,
                true,
                ticket ? ticket.price * 100 : undefined,
                ticket?.name,
              ).catch(e => console.error("[email] organizer payment email error:", e));
            }
          }).catch(() => {});
      }

      if (club.creatorUserId && club.payoutsEnabled) {
        const notifType = transferStatus === "transferred" ? "payout_transferred" : transferStatus === "failed" ? "payout_failed" : "payout_pending";
        const notifMsg = transferStatus === "transferred"
          ? `₹${(breakdown.baseAmount / 100).toFixed(2)} from ${event.title} has been transferred to your account.`
          : transferStatus === "failed"
          ? `Transfer of ₹${(breakdown.baseAmount / 100).toFixed(2)} from ${event.title} failed. Please check the admin dashboard.`
          : `Payment received for ${event.title}. Transfer will be processed shortly.`;
        await storage.createNotification({
          userId: club.creatorUserId,
          type: notifType,
          title: transferStatus === "transferred" ? "Payout Transferred!" : transferStatus === "failed" ? "Transfer Failed" : "Payment Received",
          message: notifMsg,
          linkUrl: `/organizer/earnings?club=${club.id}`,
          isRead: false,
        });
        if (transferStatus === "transferred") {
          storage.getUser(club.creatorUserId).then(organizer => {
            if (organizer?.email) {
              sendPayoutTransferredEmail(
                organizer.email,
                organizer.firstName ?? "there",
                breakdown.baseAmount,
                event.title,
                club.id,
              ).catch(e => console.error("[email] payout email error:", e));
            }
          }).catch(() => {});
        }
      }

      res.json({ success: true, rsvp, transaction: { ...tx, status: transferStatus, razorpayTransferId: transferId } });
    } catch (err) {
      console.error("Error verifying payment:", err);
      res.status(500).json({ message: "Payment verification failed" });
    }
  });

  app.post("/api/payments/webhook", async (req: any, res) => {
    const webhookStart = Date.now();
    try {
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      if (!webhookSecret) {
        console.error("[webhook] RAZORPAY_WEBHOOK_SECRET not set — rejecting unsigned request");
        return res.status(400).json({ message: "Webhook secret not configured" });
      }

      const receivedSignature = req.headers["x-razorpay-signature"] as string;
      if (!receivedSignature) {
        return res.status(400).json({ message: "Missing webhook signature" });
      }
      const body = req.rawBody ? String(req.rawBody) : JSON.stringify(req.body);
      const expectedSig = crypto.createHmac("sha256", webhookSecret).update(body).digest("hex");
      if (receivedSignature !== expectedSig) {
        return res.status(400).json({ message: "Invalid webhook signature" });
      }

      const webhookEvent = req.body?.event as string | undefined;
      const payload = req.body?.payload as Record<string, unknown> | undefined;

      if (webhookEvent === "payment.captured") {
        const paymentEntity = (payload?.payment as Record<string, unknown>)?.entity as Record<string, unknown> | undefined;
        const orderId = paymentEntity?.order_id as string | undefined;
        const paymentId = paymentEntity?.id as string | undefined;
        const amountPaise: number = (paymentEntity?.amount as number | undefined) ?? 0;

        if (!orderId || !paymentId) {
          console.warn("[webhook] payment.captured missing orderId/paymentId");
          await storage.insertWebhookLog({ eventType: "payment.captured", status: "skipped", errorMessage: "Missing orderId or paymentId", durationMs: Date.now() - webhookStart }).catch(() => {});
          return res.json({ status: "ok" });
        }

        const existingTx = await storage.getPlatformTransactionByPaymentId(paymentId);
        if (existingTx) {
          await storage.insertWebhookLog({ eventType: "payment.captured", razorpayPaymentId: paymentId, razorpayOrderId: orderId, status: "duplicate", durationMs: Date.now() - webhookStart }).catch(() => {});
          if ((existingTx.status === "pending" || existingTx.status === "failed") && razorpay) {
            const club = await storage.getClub(existingTx.clubId);
            if (club?.razorpayFundAccountId && club.payoutsEnabled) {
              try {
                const transferId = await attemptRouteTransfer(paymentId, existingTx.baseAmount, club.razorpayFundAccountId);
                await storage.updatePlatformTransaction(existingTx.id, { status: "transferred", razorpayTransferId: transferId });
                console.log(`[webhook] Retried transfer for existing tx ${existingTx.id}: ${transferId}`);
                if (club.creatorUserId) {
                  const retryEvent = await storage.getEvent(existingTx.eventId);
                  await storage.createNotification({
                    userId: club.creatorUserId,
                    type: "payout_transferred",
                    title: "Payout Transferred!",
                    message: `₹${(existingTx.baseAmount / 100).toFixed(2)} from ${retryEvent?.title ?? "an event"} has been transferred to your account.`,
                    linkUrl: `/organizer/earnings?club=${club.id}`,
                    isRead: false,
                  });
                  storage.getUser(club.creatorUserId).then(organizer => {
                    if (organizer?.email) {
                      sendPayoutTransferredEmail(
                        organizer.email,
                        organizer.firstName ?? "there",
                        existingTx.baseAmount,
                        retryEvent?.title ?? "an event",
                        club.id,
                      ).catch(e => console.error("[email] retry payout email error:", e));
                    }
                  }).catch(() => {});
                }
              } catch (err) {
                console.error("[webhook] Transfer retry failed:", err);
                if (club.creatorUserId) {
                  const retryEvent = await storage.getEvent(existingTx.eventId);
                  await storage.createNotification({
                    userId: club.creatorUserId,
                    type: "payout_failed",
                    title: "Transfer Failed",
                    message: `Transfer of ₹${(existingTx.baseAmount / 100).toFixed(2)} from ${retryEvent?.title ?? "an event"} failed. Please check the admin dashboard.`,
                    linkUrl: `/organizer/earnings?club=${club.id}`,
                    isRead: false,
                  });
                }
              }
            }
          }
          return res.json({ status: "ok" });
        }

        if (!razorpay) return res.json({ status: "ok" });
        let rzpOrder: RazorpayOrderEntity;
        try {
          rzpOrder = await fetchRazorpayOrder(orderId);
        } catch (err) {
          console.error("[webhook] Could not fetch order:", err);
          return res.json({ status: "ok" });
        }

        const notes = rzpOrder.notes ?? {};
        const eventId = notes.eventId;
        const userId = notes.userId;
        const ticketTypeIdRaw = notes.ticketTypeId;

        if (!eventId || !userId) {
          console.warn("[webhook] Order missing eventId/userId notes, skipping RSVP creation");
          return res.json({ status: "ok" });
        }

        const event = await storage.getEvent(eventId);
        const club = event ? await storage.getClub(event.clubId) : null;
        if (!event || !club) {
          console.warn(`[webhook] Event or club not found for eventId=${eventId}`);
          return res.json({ status: "ok" });
        }

        const tickets = await storage.getEventTicketTypes(event.id);
        const ticketTypeId = ticketTypeIdRaw ? parseInt(ticketTypeIdRaw) : null;
        const ticket = ticketTypeId ? tickets.find(t => t.id === ticketTypeId) : null;

        const baseAmountPaise = ticket ? ticket.price * 100 : 0;
        const breakdown = calculateCommission(baseAmountPaise, club, event);

        if (amountPaise > 0 && amountPaise !== breakdown.totalAmount) {
          console.error(`[webhook] Amount mismatch: payment=${amountPaise} expected=${breakdown.totalAmount} for event=${eventId}`);
          return res.json({ status: "ok" });
        }

        const existingRsvp = await storage.getUserRsvp(event.id, userId);
        let rsvp = existingRsvp && (existingRsvp.status === "going" || existingRsvp.status === "waitlisted")
          ? existingRsvp
          : null;

        if (!rsvp) {
          const rsvpCount = await storage.getRsvpCount(event.id);
          const rsvpStatus = rsvpCount >= event.maxCapacity ? "waitlisted" : "going";
          const rawToken2 = crypto.randomUUID();
          rsvp = await storage.createRsvp({
            eventId: event.id,
            userId,
            status: rsvpStatus,
            ticketTypeId: ticket?.id,
            ticketTypeName: ticket?.name,
            razorpayOrderId: orderId,
            razorpayPaymentId: paymentId,
            paymentStatus: "paid",
          }, hashCheckinToken(rawToken2));
          console.log(`[webhook] Created RSVP ${rsvp.id} for user=${userId} event=${eventId}`);
        }

        const tx = await storage.createPlatformTransaction({
          eventId: event.id,
          rsvpId: rsvp.id,
          clubId: club.id,
          userId,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          totalAmount: breakdown.totalAmount,
          baseAmount: breakdown.baseAmount,
          platformFee: breakdown.platformFee,
          currency: "INR",
          status: "pending",
        });

        let transferStatus = "pending";
        let transferId: string | undefined;
        if (club.razorpayFundAccountId && club.payoutsEnabled) {
          try {
            transferId = await attemptRouteTransfer(paymentId, breakdown.baseAmount, club.razorpayFundAccountId);
            transferStatus = "transferred";
          } catch (err) {
            console.error("[webhook] Route transfer failed:", err);
            transferStatus = "failed";
          }
        }

        await storage.updatePlatformTransaction(tx.id, {
          status: transferStatus as "pending" | "transferred" | "failed",
          razorpayTransferId: transferId,
        });

        const eventDate = new Date(event.startsAt).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
        await storage.createNotification({
          userId,
          type: "rsvp_confirmed",
          title: "Payment Confirmed — You're in!",
          message: `Your payment for ${event.title} on ${eventDate} has been confirmed.`,
          linkUrl: `/event/${event.id}`,
          isRead: false,
        });

        if (club.creatorUserId && club.payoutsEnabled) {
          const notifType = transferStatus === "transferred" ? "payout_transferred" : transferStatus === "failed" ? "payout_failed" : "payout_pending";
          const notifMsg = transferStatus === "transferred"
            ? `₹${(breakdown.baseAmount / 100).toFixed(2)} from ${event.title} has been transferred to your account.`
            : transferStatus === "failed"
            ? `Transfer of ₹${(breakdown.baseAmount / 100).toFixed(2)} from ${event.title} failed. Please check the admin dashboard.`
            : `Payment received for ${event.title}. Transfer will be processed shortly.`;
          await storage.createNotification({
            userId: club.creatorUserId,
            type: notifType,
            title: transferStatus === "transferred" ? "Payout Transferred!" : transferStatus === "failed" ? "Transfer Failed" : "Payment Received",
            message: notifMsg,
            linkUrl: `/organizer/earnings?club=${club.id}`,
            isRead: false,
          });
          if (transferStatus === "transferred") {
            storage.getUser(club.creatorUserId).then(organizer => {
              if (organizer?.email) {
                sendPayoutTransferredEmail(
                  organizer.email,
                  organizer.firstName ?? "there",
                  breakdown.baseAmount,
                  event.title,
                  club.id,
                ).catch(e => console.error("[email] webhook payout email error:", e));
              }
            }).catch(() => {});
          }
        }

        console.log(`[webhook] payment.captured processed: tx=${tx.id} transfer=${transferStatus}`);
        await storage.insertWebhookLog({ eventType: "payment.captured", razorpayPaymentId: paymentId, razorpayOrderId: orderId, status: "success", durationMs: Date.now() - webhookStart }).catch(() => {});
      } else {
        await storage.insertWebhookLog({ eventType: webhookEvent ?? "unknown", status: "skipped", errorMessage: `Unhandled event type: ${webhookEvent}`, durationMs: Date.now() - webhookStart }).catch(() => {});
      }

      res.json({ status: "ok" });
    } catch (err) {
      console.error("Webhook error:", err);
      await storage.insertWebhookLog({ eventType: (req.body?.event as string) ?? "unknown", status: "failed", errorMessage: String(err), durationMs: Date.now() - webhookStart }).catch(() => {});
      res.status(500).json({ message: "Webhook processing failed" });
    }
  });

  app.get("/api/organizer/clubs/:id/payout-setup", isAuthenticated, requireClubManager("id"), async (req: any, res) => {
    try {
      const club = await storage.getClub(req.params.id);
      if (!club) return res.status(404).json({ message: "Club not found" });

      const maskedAccount = club.bankAccountNumber
        ? `••••${club.bankAccountNumber.slice(-4)}`
        : null;

      const maskedUpi = club.upiId
        ? (() => {
            const atIndex = club.upiId.lastIndexOf("@");
            if (atIndex > 1) {
              return `${club.upiId.slice(0, 2)}••••${club.upiId.slice(atIndex)}`;
            }
            return `••••${club.upiId.slice(-6)}`;
          })()
        : null;

      res.json({
        payoutsEnabled: club.payoutsEnabled ?? false,
        payoutMethod: club.payoutMethod ?? "bank",
        bankAccountName: club.bankAccountName,
        maskedAccountNumber: maskedAccount,
        maskedIfsc: club.bankIfsc ? `${club.bankIfsc.slice(0, 4)}••••••` : null,
        maskedUpiId: maskedUpi,
        payoutConfigured: Boolean(club.razorpayFundAccountId),
      });
    } catch (err) {
      console.error("Error fetching payout setup:", err);
      res.status(500).json({ message: "Failed to fetch payout setup" });
    }
  });

  app.post("/api/organizer/clubs/:id/payout-setup", isAuthenticated, requireClubManager("id"), async (req: any, res) => {
    try {
      const clubId = req.params.id;
      const club = await storage.getClub(clubId);
      if (!club) return res.status(404).json({ message: "Club not found" });

      const { payoutMethod, bankAccountName, bankAccountNumber, bankIfsc, upiId } = req.body;
      if (!payoutMethod || !["bank", "upi"].includes(payoutMethod)) {
        return res.status(400).json({ message: "payoutMethod must be 'bank' or 'upi'" });
      }

      if (payoutMethod === "bank") {
        if (!bankAccountName?.trim()) return res.status(400).json({ message: "Account holder name is required" });
        if (!bankAccountNumber?.trim() || bankAccountNumber.replace(/\D/g, "").length < 9) return res.status(400).json({ message: "Valid bank account number is required" });
        if (!bankIfsc?.trim() || !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankIfsc.trim().toUpperCase())) return res.status(400).json({ message: "Valid IFSC code is required (e.g. HDFC0001234)" });
      } else {
        if (!upiId?.trim() || !upiId.includes("@")) return res.status(400).json({ message: "Valid UPI ID is required (e.g. name@upi)" });
      }

      let contactId = club.razorpayContactId;
      let fundAccountId = club.razorpayFundAccountId;
      let payoutsEnabled = false;

      if (razorpay) {
        try {
          const organiserUser = await storage.getUser(club.creatorUserId ?? "");
          const contactName = club.organizerName || organiserUser?.firstName || club.name;
          const contactEmail = organiserUser?.email ?? undefined;

          if (!contactId) {
            const contact = await createRazorpayContact({
              name: contactName,
              email: contactEmail,
              type: "vendor",
              reference_id: clubId,
            });
            contactId = contact.id;
          }

          const fundAccountPayload: Record<string, unknown> = {
            contact_id: contactId,
            account_type: payoutMethod === "upi" ? "vpa" : "bank_account",
          };
          if (payoutMethod === "upi") {
            fundAccountPayload.vpa = { address: upiId.trim() };
          } else {
            fundAccountPayload.bank_account = {
              name: bankAccountName.trim(),
              ifsc: bankIfsc.trim().toUpperCase(),
              account_number: bankAccountNumber.trim(),
            };
          }
          const fundAccount = await createRazorpayFundAccount(fundAccountPayload);
          fundAccountId = fundAccount.id;
          payoutsEnabled = true;
        } catch (rzpErr: any) {
          console.error("Razorpay contact/fund account creation error:", rzpErr);
          payoutsEnabled = false;
        }
      }

      const updated = await storage.updateClubPayoutSetup(clubId, {
        razorpayContactId: contactId ?? undefined,
        razorpayFundAccountId: fundAccountId ?? undefined,
        bankAccountName: payoutMethod === "bank" ? bankAccountName?.trim() : undefined,
        bankAccountNumber: payoutMethod === "bank" ? bankAccountNumber?.trim() : undefined,
        bankIfsc: payoutMethod === "bank" ? bankIfsc?.trim().toUpperCase() : undefined,
        upiId: payoutMethod === "upi" ? upiId?.trim() : undefined,
        payoutMethod,
        payoutsEnabled: razorpay ? payoutsEnabled : false,
      });

      const maskedAccount = updated?.bankAccountNumber ? `••••${updated.bankAccountNumber.slice(-4)}` : null;
      res.json({
        success: true,
        payoutsEnabled: updated?.payoutsEnabled ?? false,
        payoutMethod: updated?.payoutMethod ?? payoutMethod,
        bankAccountName: updated?.bankAccountName,
        maskedAccountNumber: maskedAccount,
        bankIfsc: updated?.bankIfsc,
        upiId: updated?.upiId,
      });
    } catch (err) {
      console.error("Error saving payout setup:", err);
      res.status(500).json({ message: "Failed to save payout details" });
    }
  });

  app.get("/api/organizer/clubs/:id/earnings", isAuthenticated, requireClubManager("id"), async (req: any, res) => {
    try {
      const earnings = await storage.getClubEarnings(req.params.id);
      res.json(earnings);
    } catch (err) {
      console.error("Error fetching earnings:", err);
      res.status(500).json({ message: "Failed to fetch earnings" });
    }
  });

  app.get("/api/organizer/clubs/:id/earnings/all", isAuthenticated, requireClubManager("id"), async (req: any, res) => {
    try {
      const { status, page, limit } = req.query as Record<string, string | undefined>;
      const result = await storage.getAllClubEarnings(req.params.id, {
        status: status && status !== "all" ? status : undefined,
        page: page ? parseInt(page) : 1,
        limit: limit ? parseInt(limit) : 20,
      });
      res.json(result);
    } catch (err) {
      console.error("Error fetching all earnings:", err);
      res.status(500).json({ message: "Failed to fetch earnings history" });
    }
  });

  app.get("/api/organizer/clubs/:id/earnings/export", isAuthenticated, requireClubManager("id"), async (req: any, res) => {
    try {
      const { status } = req.query as Record<string, string | undefined>;
      const normalizedStatus = status && status !== "all" ? status : undefined;

      // First get the actual total so we export every row without a hardcoded cap
      const { total } = await storage.getAllClubEarnings(req.params.id, {
        status: normalizedStatus,
        page: 1,
        limit: 1,
      });
      const result = await storage.getAllClubEarnings(req.params.id, {
        status: normalizedStatus,
        page: 1,
        limit: Math.max(total, 1),
      });

      const rows = result.transactions;
      const headers = ["Date", "Event", "Ticket Type", "Total Paid (₹)", "Platform Fee (₹)", "You Receive (₹)", "Status", "Payment ID"];
      const csvLines = [
        headers.join(","),
        ...rows.map(tx => [
          new Date(tx.createdAt ?? Date.now()).toLocaleDateString("en-IN"),
          `"${(tx.eventTitle ?? "").replace(/"/g, '""')}"`,
          `"${(tx.ticketTypeName ?? "Standard").replace(/"/g, '""')}"`,
          (tx.totalAmount / 100).toFixed(2),
          (tx.platformFee / 100).toFixed(2),
          (tx.baseAmount / 100).toFixed(2),
          tx.status,
          tx.razorpayPaymentId ?? "",
        ].join(",")),
      ];

      const csv = csvLines.join("\n");
      const filename = `earnings-export-${new Date().toISOString().slice(0, 10)}.csv`;
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send("\uFEFF" + csv);
    } catch (err) {
      console.error("Error exporting earnings CSV:", err);
      res.status(500).json({ message: "Failed to export earnings" });
    }
  });

  app.post("/api/admin/payments/retry/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const tx = await storage.getPlatformTransactionById(String(req.params.id));
      if (!tx) return res.status(404).json({ message: "Transaction not found" });
      if (tx.status === "transferred") return res.status(400).json({ message: "Transfer already completed" });

      const club = await storage.getClub(tx.clubId);
      if (!club) return res.status(404).json({ message: "Club not found" });
      if (!club.razorpayFundAccountId || !club.payoutsEnabled) {
        return res.status(400).json({ message: "Club payout not set up — organiser must configure payout details first" });
      }
      if (!razorpay) {
        return res.status(503).json({ message: "Payments not configured" });
      }

      let transferId: string;
      try {
        transferId = await attemptRouteTransfer(tx.razorpayPaymentId, tx.baseAmount, club.razorpayFundAccountId);
      } catch (transferErr: any) {
        console.error("Retry transfer failed:", transferErr);
        return res.status(500).json({ message: "Transfer retry failed — " + (transferErr.message ?? "unknown error") });
      }

      const updated = await storage.updatePlatformTransaction(tx.id, { status: "transferred", razorpayTransferId: transferId });

      if (club.creatorUserId) {
        await storage.createNotification({
          userId: club.creatorUserId,
          type: "payout_transferred",
          title: "Payout Transferred!",
          message: `₹${(tx.baseAmount / 100).toFixed(2)} has been transferred to your account.`,
          linkUrl: `/organizer/earnings?club=${club.id}`,
          isRead: false,
        });
      }

      res.json({ success: true, transaction: updated });
    } catch (err) {
      console.error("Error retrying transfer:", err);
      res.status(500).json({ message: "Failed to retry transfer" });
    }
  });

  app.get("/api/payments/receipt/:transactionId", isAuthenticated, async (req: any, res) => {
    try {
      const tx = await storage.getPlatformTransactionById(req.params.transactionId);
      if (!tx) return res.status(404).json({ message: "Transaction not found" });
      const requestUserId = req.user?.id;
      const requestRole = req.user?.role;
      if (requestRole !== "admin") {
        const club = await storage.getClub(tx.clubId);
        const isOwner = tx.userId === requestUserId;
        const isManager = club?.creatorUserId === requestUserId || (club?.coOrganiserUserIds ?? []).includes(requestUserId);
        if (!isOwner && !isManager) return res.status(403).json({ message: "Forbidden" });
      }

      const enriched = (await storage.getPlatformTransactions({ clubId: tx.clubId, page: 1, limit: 1000 })).transactions.find(t => t.id === tx.id);

      const he = (s: string) =>
        s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

      const eventTitle = he(enriched?.eventTitle ?? "Event");
      const clubName = he(enriched?.clubName ?? "Club");
      const userName = he(enriched?.userName ?? "Member");
      const ticketName = he(enriched?.ticketTypeName ?? "Standard");

      const date = new Date(tx.createdAt!).toLocaleString("en-IN", { dateStyle: "long", timeStyle: "short" });
      const total = (tx.totalAmount / 100).toFixed(2);
      const fee = (tx.platformFee / 100).toFixed(2);
      const base = (tx.baseAmount / 100).toFixed(2);
      const statusColor = tx.status === "transferred" ? "#059669" : tx.status === "failed" ? "#dc2626" : "#d97706";

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>Payment Receipt – ${eventTitle}</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{font-family:'Segoe UI',sans-serif;background:#f5f0eb;display:flex;justify-content:center;padding:40px 16px;color:#1a1a1a}
  .card{background:#fff;border-radius:20px;max-width:480px;width:100%;padding:40px;box-shadow:0 4px 24px rgba(0,0,0,0.08)}
  .logo{font-size:22px;font-weight:900;letter-spacing:-0.5px;margin-bottom:24px;color:#1a1a1a}
  .logo span{color:#c84b31}
  h1{font-size:20px;font-weight:800;margin-bottom:4px}
  .sub{font-size:13px;color:#888;margin-bottom:28px}
  .row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #f0ebe5}
  .row:last-child{border-bottom:none}
  .row .label{font-size:13px;color:#666}
  .row .value{font-size:13px;font-weight:600;color:#1a1a1a;text-align:right;max-width:60%}
  .total-row{background:#f5f0eb;border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;margin-top:20px}
  .total-row .label{font-size:14px;font-weight:700;color:#1a1a1a}
  .total-row .value{font-size:20px;font-weight:900;color:#1a1a1a}
  .badge{display:inline-block;padding:4px 12px;border-radius:99px;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.5px}
  .footer{margin-top:28px;font-size:11px;color:#bbb;text-align:center;line-height:1.6}
  @media print{body{background:#fff;padding:0}.card{box-shadow:none;border-radius:0;padding:28px}}
</style>
</head>
<body>
<div class="card">
  <div class="logo">Cult<span>Fam</span></div>
  <h1>Payment Receipt</h1>
  <div class="sub">${date}</div>

  <div class="row"><span class="label">Event</span><span class="value">${eventTitle}</span></div>
  <div class="row"><span class="label">Club</span><span class="value">${clubName}</span></div>
  <div class="row"><span class="label">Member</span><span class="value">${userName}</span></div>
  <div class="row"><span class="label">Ticket Type</span><span class="value">${ticketName}</span></div>
  <div class="row"><span class="label">Payment ID</span><span class="value" style="font-size:11px;font-family:monospace">${tx.razorpayPaymentId}</span></div>
  <div class="row"><span class="label">Order ID</span><span class="value" style="font-size:11px;font-family:monospace">${tx.razorpayOrderId}</span></div>
  <div class="row">
    <span class="label">Payout Status</span>
    <span class="badge" style="background:${statusColor}22;color:${statusColor}">${tx.status}</span>
  </div>
  <div class="row"><span class="label">Ticket Price</span><span class="value">₹${base}</span></div>
  <div class="row"><span class="label">Platform Fee</span><span class="value">₹${fee}</span></div>

  <div class="total-row">
    <span class="label">Total Paid</span>
    <span class="value">₹${total}</span>
  </div>

  <div class="footer">
    This is an auto-generated receipt from TribeUp.<br/>
    For disputes, contact support@tribeup.in
  </div>
</div>
</body>
</html>`;

      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.send(html);
    } catch (err) {
      console.error("Error generating receipt:", err);
      res.status(500).json({ message: "Failed to generate receipt" });
    }
  });
}
