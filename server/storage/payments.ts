import { eq, desc, asc, and, or, gte, lte, sql } from "drizzle-orm";
import { db } from "../db";
import {
  platformTransactions, events, clubs, eventRsvps, eventTicketTypes, users, webhookLogs,
  type PlatformTransaction, type InsertPlatformTransaction, type WebhookLog, type InsertWebhookLog,
  type EventRsvp, type InsertEventRsvp,
} from "@shared/schema";

function padMonthlyRevenue(rows: { month: string; revenue: number }[], months = 6): { month: string; revenue: number }[] {
  const map = new Map(rows.map(r => [r.month, r.revenue]));
  const result: { month: string; revenue: number }[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    result.push({ month: key, revenue: map.get(key) ?? 0 });
  }
  return result;
}

export const paymentsStorage = {
  async atomicCreateRsvpAndTransaction(
    rsvpData: InsertEventRsvp,
    makeTxData: (rsvpId: string) => InsertPlatformTransaction,
  ): Promise<{ rsvp: EventRsvp; transaction: PlatformTransaction }> {
    return db.transaction(async (dbTx) => {
      const [existing] = await dbTx
        .select()
        .from(eventRsvps)
        .where(and(eq(eventRsvps.eventId, rsvpData.eventId), eq(eventRsvps.userId, rsvpData.userId)));

      let rsvp: EventRsvp;
      if (existing) {
        const [updated] = await dbTx
          .update(eventRsvps)
          .set({
            status: "going",
            ...(rsvpData.ticketTypeId !== undefined
              ? { ticketTypeId: rsvpData.ticketTypeId, ticketTypeName: rsvpData.ticketTypeName }
              : {}),
          })
          .where(eq(eventRsvps.id, existing.id))
          .returning();
        rsvp = updated;
      } else {
        const [created] = await dbTx.insert(eventRsvps).values(rsvpData).returning();
        rsvp = created;
      }

      const [transaction] = await dbTx.insert(platformTransactions).values(makeTxData(rsvp.id)).returning();
      return { rsvp, transaction };
    });
  },

  async createPlatformTransaction(data: InsertPlatformTransaction): Promise<PlatformTransaction> {
    const [created] = await db.insert(platformTransactions).values(data).returning();
    return created;
  },

  async updatePlatformTransaction(id: string, data: Partial<Pick<PlatformTransaction, "status" | "razorpayTransferId">>): Promise<PlatformTransaction | undefined> {
    const [updated] = await db.update(platformTransactions).set(data).where(eq(platformTransactions.id, id)).returning();
    return updated;
  },

  async getPlatformTransactions(params: { clubId?: string; userId?: string; status?: string; search?: string; fromDate?: string; toDate?: string; page?: number; limit?: number }): Promise<{ transactions: (PlatformTransaction & { eventTitle: string; clubName: string; userName: string | null; ticketTypeName: string | null })[]; total: number }> {
    const conditions = [];
    if (params.clubId) conditions.push(eq(platformTransactions.clubId, params.clubId));
    if (params.userId) conditions.push(eq(platformTransactions.userId, params.userId));
    if (params.status) conditions.push(eq(platformTransactions.status, params.status));
    if (params.search) {
      const q = `%${params.search}%`;
      conditions.push(or(
        sql`${events.title} ILIKE ${q}`,
        sql`${clubs.name} ILIKE ${q}`,
        sql`${users.firstName} ILIKE ${q}`,
        sql`${users.lastName} ILIKE ${q}`,
        sql`${platformTransactions.razorpayPaymentId} ILIKE ${q}`,
      )!);
    }
    if (params.fromDate) {
      conditions.push(gte(platformTransactions.createdAt, new Date(params.fromDate)));
    }
    if (params.toDate) {
      const to = new Date(params.toDate);
      to.setHours(23, 59, 59, 999);
      conditions.push(lte(platformTransactions.createdAt, to));
    }

    const limit = params.limit ?? 20;
    const offset = ((params.page ?? 1) - 1) * limit;
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const txs = await db.select({
      id: platformTransactions.id,
      eventId: platformTransactions.eventId,
      rsvpId: platformTransactions.rsvpId,
      clubId: platformTransactions.clubId,
      userId: platformTransactions.userId,
      razorpayOrderId: platformTransactions.razorpayOrderId,
      razorpayPaymentId: platformTransactions.razorpayPaymentId,
      razorpayTransferId: platformTransactions.razorpayTransferId,
      totalAmount: platformTransactions.totalAmount,
      baseAmount: platformTransactions.baseAmount,
      platformFee: platformTransactions.platformFee,
      currency: platformTransactions.currency,
      status: platformTransactions.status,
      createdAt: platformTransactions.createdAt,
      eventTitle: events.title,
      clubName: clubs.name,
      userName: sql<string | null>`trim(concat(${users.firstName}, ' ', coalesce(${users.lastName}, '')))`,
      ticketTypeName: eventTicketTypes.name,
    })
      .from(platformTransactions)
      .leftJoin(events, eq(platformTransactions.eventId, events.id))
      .leftJoin(clubs, eq(platformTransactions.clubId, clubs.id))
      .leftJoin(users, eq(platformTransactions.userId, users.id))
      .leftJoin(eventRsvps, eq(platformTransactions.rsvpId, eventRsvps.id))
      .leftJoin(eventTicketTypes, eq(eventRsvps.ticketTypeId, eventTicketTypes.id))
      .where(where)
      .orderBy(desc(platformTransactions.createdAt))
      .limit(limit)
      .offset(offset);

    const [countRow] = await db.select({ count: sql<number>`count(*)::int` })
      .from(platformTransactions)
      .leftJoin(events, eq(platformTransactions.eventId, events.id))
      .leftJoin(clubs, eq(platformTransactions.clubId, clubs.id))
      .leftJoin(users, eq(platformTransactions.userId, users.id))
      .where(where);

    return {
      transactions: txs.map(r => ({
        ...r,
        eventTitle: r.eventTitle ?? "Unknown Event",
        clubName: r.clubName ?? "Unknown Club",
        userName: r.userName ?? null,
        ticketTypeName: r.ticketTypeName ?? null,
      })),
      total: countRow?.count ?? 0,
    };
  },

  async getPlatformTransactionByRsvpId(rsvpId: string): Promise<PlatformTransaction | undefined> {
    const [tx] = await db.select().from(platformTransactions).where(eq(platformTransactions.rsvpId, rsvpId));
    return tx;
  },

  async getPlatformTransactionById(id: string): Promise<PlatformTransaction | undefined> {
    const [tx] = await db.select().from(platformTransactions).where(eq(platformTransactions.id, id));
    return tx;
  },

  async getPlatformTransactionByPaymentId(razorpayPaymentId: string): Promise<PlatformTransaction | undefined> {
    const [tx] = await db.select().from(platformTransactions).where(eq(platformTransactions.razorpayPaymentId, razorpayPaymentId));
    return tx;
  },

  async getClubEarnings(clubId: string): Promise<{
    totalTransferred: number;
    totalPending: number;
    totalFailed: number;
    totalTransactionCount: number;
    totalTransferredCount: number;
    totalPendingCount: number;
    totalFailedCount: number;
    recentTransactions: (PlatformTransaction & { eventTitle: string })[];
    grandTotal: number;
    monthlyRevenue: Array<{ month: string; revenue: number }>;
    eventBreakdown: Array<{
      eventId: string;
      eventTitle: string;
      startsAt: Date | null;
      totalTicketsSold: number;
      totalRevenue: number;
      ticketTypes: Array<{ name: string; priceEach: number; count: number; subtotal: number }>;
    }>;
    commissionType: string | null;
    commissionValue: number | null;
    commissionSetByAdmin: boolean | null;
  }> {
    const [statsAndGrand] = await db.select({
      totalTransferred: sql<number>`coalesce(sum(case when ${platformTransactions.status} = 'transferred' then ${platformTransactions.baseAmount} else 0 end), 0)::int`,
      totalPending: sql<number>`coalesce(sum(case when ${platformTransactions.status} = 'pending' then ${platformTransactions.baseAmount} else 0 end), 0)::int`,
      totalFailed: sql<number>`coalesce(sum(case when ${platformTransactions.status} = 'failed' then ${platformTransactions.baseAmount} else 0 end), 0)::int`,
      grandTotal: sql<number>`coalesce(sum(${platformTransactions.baseAmount}), 0)::int`,
      totalTransactionCount: sql<number>`count(*)::int`,
      totalTransferredCount: sql<number>`count(case when ${platformTransactions.status} = 'transferred' then 1 end)::int`,
      totalPendingCount: sql<number>`count(case when ${platformTransactions.status} = 'pending' then 1 end)::int`,
      totalFailedCount: sql<number>`count(case when ${platformTransactions.status} = 'failed' then 1 end)::int`,
    }).from(platformTransactions).where(eq(platformTransactions.clubId, clubId));

    const [recent, breakdownRows, monthlyRows, clubInfo] = await Promise.all([
      db.select({
        id: platformTransactions.id,
        eventId: platformTransactions.eventId,
        rsvpId: platformTransactions.rsvpId,
        clubId: platformTransactions.clubId,
        userId: platformTransactions.userId,
        razorpayOrderId: platformTransactions.razorpayOrderId,
        razorpayPaymentId: platformTransactions.razorpayPaymentId,
        razorpayTransferId: platformTransactions.razorpayTransferId,
        totalAmount: platformTransactions.totalAmount,
        baseAmount: platformTransactions.baseAmount,
        platformFee: platformTransactions.platformFee,
        currency: platformTransactions.currency,
        status: platformTransactions.status,
        createdAt: platformTransactions.createdAt,
        eventTitle: events.title,
      })
        .from(platformTransactions)
        .leftJoin(events, eq(platformTransactions.eventId, events.id))
        .where(eq(platformTransactions.clubId, clubId))
        .orderBy(desc(platformTransactions.createdAt))
        .limit(10),

      db.select({
        eventId: events.id,
        eventTitle: events.title,
        startsAt: events.startsAt,
        ticketName: sql<string>`coalesce(${eventTicketTypes.name}, ${eventRsvps.ticketTypeName}, 'Standard')`,
        ticketPrice: sql<number | null>`${eventTicketTypes.price}`,
        count: sql<number>`count(${platformTransactions.id})::int`,
        subtotal: sql<number>`sum(${platformTransactions.baseAmount})::int`,
      })
        .from(platformTransactions)
        .innerJoin(events, eq(platformTransactions.eventId, events.id))
        .leftJoin(eventRsvps, eq(platformTransactions.rsvpId, eventRsvps.id))
        .leftJoin(eventTicketTypes, eq(eventRsvps.ticketTypeId, eventTicketTypes.id))
        .where(eq(platformTransactions.clubId, clubId))
        .groupBy(events.id, events.title, events.startsAt, eventTicketTypes.name, eventRsvps.ticketTypeName, eventTicketTypes.price)
        .orderBy(desc(events.startsAt)),

      db.select({
        month: sql<string>`to_char(date_trunc('month', ${platformTransactions.createdAt}), 'YYYY-MM')`,
        revenue: sql<number>`coalesce(sum(${platformTransactions.baseAmount}), 0)::int`,
      })
        .from(platformTransactions)
        .where(and(
          eq(platformTransactions.clubId, clubId),
          sql`${platformTransactions.createdAt} >= date_trunc('month', now()) - interval '5 months'`
        ))
        .groupBy(sql`date_trunc('month', ${platformTransactions.createdAt})`)
        .orderBy(asc(sql`date_trunc('month', ${platformTransactions.createdAt})`)),

      db.select({
        commissionType: clubs.commissionType,
        commissionValue: clubs.commissionValue,
        commissionSetByAdmin: clubs.commissionSetByAdmin,
      }).from(clubs).where(eq(clubs.id, clubId)).then(rows => rows[0] ?? null),
    ]);

    // Group breakdown rows by event
    const eventMap = new Map<string, {
      eventId: string; eventTitle: string; startsAt: Date | null;
      totalTicketsSold: number; totalRevenue: number;
      ticketTypes: Array<{ name: string; priceEach: number; count: number; subtotal: number }>;
    }>();

    for (const row of breakdownRows) {
      if (!eventMap.has(row.eventId)) {
        eventMap.set(row.eventId, {
          eventId: row.eventId,
          eventTitle: row.eventTitle,
          startsAt: row.startsAt,
          totalTicketsSold: 0,
          totalRevenue: 0,
          ticketTypes: [],
        });
      }
      const ev = eventMap.get(row.eventId)!;
      // Use canonical catalog price (converted to paise) if available, else derive from actual paid amounts
      const priceEach = row.ticketPrice != null
        ? row.ticketPrice * 100
        : (row.count > 0 ? Math.round(row.subtotal / row.count) : 0);
      ev.ticketTypes.push({ name: row.ticketName, priceEach, count: row.count, subtotal: row.subtotal });
      ev.totalTicketsSold += row.count;
      ev.totalRevenue += row.subtotal;
    }

    return {
      totalTransferred: statsAndGrand?.totalTransferred ?? 0,
      totalPending: statsAndGrand?.totalPending ?? 0,
      totalFailed: statsAndGrand?.totalFailed ?? 0,
      totalTransactionCount: statsAndGrand?.totalTransactionCount ?? 0,
      totalTransferredCount: statsAndGrand?.totalTransferredCount ?? 0,
      totalPendingCount: statsAndGrand?.totalPendingCount ?? 0,
      totalFailedCount: statsAndGrand?.totalFailedCount ?? 0,
      grandTotal: statsAndGrand?.grandTotal ?? 0,
      recentTransactions: recent.map(r => ({ ...r, eventTitle: r.eventTitle ?? "Unknown Event" })),
      monthlyRevenue: padMonthlyRevenue(monthlyRows),
      eventBreakdown: Array.from(eventMap.values()),
      commissionType: clubInfo?.commissionType ?? null,
      commissionValue: clubInfo?.commissionValue ?? null,
      commissionSetByAdmin: clubInfo?.commissionSetByAdmin ?? null,
    };
  },

  async getAllClubEarnings(clubId: string, params: { status?: string; page?: number; limit?: number }): Promise<{ transactions: (PlatformTransaction & { eventTitle: string; ticketTypeName: string | null })[]; total: number }> {
    const conditions = [eq(platformTransactions.clubId, clubId)];
    if (params.status && params.status !== "all") conditions.push(eq(platformTransactions.status, params.status as "pending" | "transferred" | "failed"));

    const limit = params.limit ?? 20;
    const offset = ((params.page ?? 1) - 1) * limit;

    const txs = await db.select({
      id: platformTransactions.id,
      eventId: platformTransactions.eventId,
      rsvpId: platformTransactions.rsvpId,
      clubId: platformTransactions.clubId,
      userId: platformTransactions.userId,
      razorpayOrderId: platformTransactions.razorpayOrderId,
      razorpayPaymentId: platformTransactions.razorpayPaymentId,
      razorpayTransferId: platformTransactions.razorpayTransferId,
      totalAmount: platformTransactions.totalAmount,
      baseAmount: platformTransactions.baseAmount,
      platformFee: platformTransactions.platformFee,
      currency: platformTransactions.currency,
      status: platformTransactions.status,
      createdAt: platformTransactions.createdAt,
      eventTitle: events.title,
      ticketTypeName: eventTicketTypes.name,
    })
      .from(platformTransactions)
      .leftJoin(events, eq(platformTransactions.eventId, events.id))
      .leftJoin(eventRsvps, eq(platformTransactions.rsvpId, eventRsvps.id))
      .leftJoin(eventTicketTypes, eq(eventRsvps.ticketTypeId, eventTicketTypes.id))
      .where(and(...conditions))
      .orderBy(desc(platformTransactions.createdAt))
      .limit(limit)
      .offset(offset);

    const [countRow] = await db.select({ count: sql<number>`count(*)::int` })
      .from(platformTransactions)
      .where(and(...conditions));

    return {
      transactions: txs.map(r => ({ ...r, eventTitle: r.eventTitle ?? "Unknown Event", ticketTypeName: r.ticketTypeName ?? null })),
      total: countRow?.count ?? 0,
    };
  },

  async getAdminPaymentStats() {
    const [statsRow] = await db.select({
      platformRevenue: sql<number>`coalesce(sum(case when ${platformTransactions.status} = 'transferred' then ${platformTransactions.platformFee} else 0 end), 0)::int`,
      totalVolume: sql<number>`coalesce(sum(${platformTransactions.totalAmount}), 0)::int`,
      pendingCount: sql<number>`count(case when ${platformTransactions.status} = 'pending' then 1 end)::int`,
      failedCount: sql<number>`count(case when ${platformTransactions.status} = 'failed' then 1 end)::int`,
    }).from(platformTransactions);

    const topClubs = await db.select({
      clubId: platformTransactions.clubId,
      clubName: clubs.name,
      city: clubs.city,
      totalVolume: sql<number>`coalesce(sum(${platformTransactions.totalAmount}), 0)::int`,
      organizerReceived: sql<number>`coalesce(sum(${platformTransactions.baseAmount}), 0)::int`,
      platformEarned: sql<number>`coalesce(sum(${platformTransactions.platformFee}), 0)::int`,
    })
      .from(platformTransactions)
      .leftJoin(clubs, eq(platformTransactions.clubId, clubs.id))
      .groupBy(platformTransactions.clubId, clubs.name, clubs.city)
      .orderBy(desc(sql`sum(${platformTransactions.totalAmount})`))
      .limit(10);

    const [commissionRates, monthlyPlatformRevenue, revenueByCity] = await Promise.all([
      db.select({
        clubId: clubs.id,
        clubName: clubs.name,
        city: clubs.city,
        commissionType: clubs.commissionType,
        commissionValue: clubs.commissionValue,
        totalTickets: sql<number>`coalesce(count(${platformTransactions.id}), 0)::int`,
        totalEarned: sql<number>`coalesce(sum(${platformTransactions.platformFee}), 0)::int`,
      })
        .from(clubs)
        .leftJoin(platformTransactions, eq(platformTransactions.clubId, clubs.id))
        .groupBy(clubs.id, clubs.name, clubs.city, clubs.commissionType, clubs.commissionValue)
        .orderBy(asc(clubs.name)),

      db.select({
        month: sql<string>`to_char(date_trunc('month', ${platformTransactions.createdAt}), 'YYYY-MM')`,
        revenue: sql<number>`coalesce(sum(${platformTransactions.platformFee}), 0)::int`,
      })
        .from(platformTransactions)
        .where(sql`${platformTransactions.createdAt} >= date_trunc('month', now()) - interval '5 months'`)
        .groupBy(sql`date_trunc('month', ${platformTransactions.createdAt})`)
        .orderBy(asc(sql`date_trunc('month', ${platformTransactions.createdAt})`)),

      db.select({
        city: clubs.city,
        totalVolume: sql<number>`coalesce(sum(${platformTransactions.totalAmount}), 0)::int`,
        platformEarned: sql<number>`coalesce(sum(${platformTransactions.platformFee}), 0)::int`,
      })
        .from(platformTransactions)
        .leftJoin(clubs, eq(platformTransactions.clubId, clubs.id))
        .groupBy(clubs.city)
        .orderBy(desc(sql`sum(${platformTransactions.totalAmount})`))
        .limit(10),
    ]);

    return {
      platformRevenue: statsRow?.platformRevenue ?? 0,
      totalVolume: statsRow?.totalVolume ?? 0,
      pendingCount: statsRow?.pendingCount ?? 0,
      failedCount: statsRow?.failedCount ?? 0,
      topClubs: topClubs.map(r => ({ clubId: r.clubId, clubName: r.clubName ?? "Unknown", city: r.city ?? "", totalVolume: r.totalVolume, organizerReceived: r.organizerReceived, platformEarned: r.platformEarned })),
      commissionRates: commissionRates.map(r => ({ clubId: r.clubId, clubName: r.clubName, city: r.city, commissionType: r.commissionType, commissionValue: r.commissionValue, totalTickets: r.totalTickets, totalEarned: r.totalEarned })),
      monthlyPlatformRevenue: padMonthlyRevenue(monthlyPlatformRevenue),
      revenueByCity: revenueByCity.map(r => ({ city: r.city ?? "Unknown", totalVolume: r.totalVolume, platformEarned: r.platformEarned })),
    };
  },

  async insertWebhookLog(data: InsertWebhookLog): Promise<WebhookLog> {
    const [row] = await db.insert(webhookLogs).values(data).returning();
    return row;
  },

  async getWebhookLogs(params: { page?: number; limit?: number; status?: string; eventType?: string }): Promise<{ logs: WebhookLog[]; total: number }> {
    const conditions = [];
    if (params.status) conditions.push(eq(webhookLogs.status, params.status));
    if (params.eventType) conditions.push(eq(webhookLogs.eventType, params.eventType));

    const limit = params.limit ?? 25;
    const offset = ((params.page ?? 1) - 1) * limit;
    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countRow] = await Promise.all([
      db.select().from(webhookLogs).where(where).orderBy(desc(webhookLogs.createdAt)).limit(limit).offset(offset),
      db.select({ count: sql<number>`count(*)::int` }).from(webhookLogs).where(where),
    ]);

    return { logs: rows, total: countRow[0]?.count ?? 0 };
  },

  async getUserPaymentHistory(userId: string): Promise<(PlatformTransaction & { eventTitle: string; clubName: string; ticketTypeName: string | null })[]> {
    const results = await db.select({
      id: platformTransactions.id,
      eventId: platformTransactions.eventId,
      rsvpId: platformTransactions.rsvpId,
      clubId: platformTransactions.clubId,
      userId: platformTransactions.userId,
      razorpayOrderId: platformTransactions.razorpayOrderId,
      razorpayPaymentId: platformTransactions.razorpayPaymentId,
      razorpayTransferId: platformTransactions.razorpayTransferId,
      totalAmount: platformTransactions.totalAmount,
      baseAmount: platformTransactions.baseAmount,
      platformFee: platformTransactions.platformFee,
      currency: platformTransactions.currency,
      status: platformTransactions.status,
      createdAt: platformTransactions.createdAt,
      eventTitle: events.title,
      clubName: clubs.name,
      ticketTypeName: eventTicketTypes.name,
    })
      .from(platformTransactions)
      .leftJoin(events, eq(platformTransactions.eventId, events.id))
      .leftJoin(clubs, eq(platformTransactions.clubId, clubs.id))
      .leftJoin(eventRsvps, eq(platformTransactions.rsvpId, eventRsvps.id))
      .leftJoin(eventTicketTypes, eq(eventRsvps.ticketTypeId, eventTicketTypes.id))
      .where(eq(platformTransactions.userId, userId))
      .orderBy(desc(platformTransactions.createdAt));

    return results.map(r => ({ ...r, eventTitle: r.eventTitle ?? "Unknown Event", clubName: r.clubName ?? "Unknown Club", ticketTypeName: r.ticketTypeName ?? null }));
  },

};
