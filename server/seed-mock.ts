/**
 * Mock data seeder — runs once to populate empty tables.
 * Safe to re-run: each section checks if data already exists before inserting.
 */
import { db } from "./db";
import { sql } from "drizzle-orm";
import {
  users, clubs, events, eventRsvps, joinRequests, clubProposals,
  platformTransactions, clubRatings, clubAnnouncements, clubMoments,
} from "@shared/schema";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(crypto.scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

function daysAgo(n: number): Date {
  return new Date(Date.now() - n * 86400000);
}
function daysFromNow(n: number): Date {
  return new Date(Date.now() + n * 86400000);
}
function randId() {
  return crypto.randomUUID();
}

export async function seedMockData() {
  console.log("[mock-seed] Starting mock data seeding...");

  // ── 1. Get club IDs ───────────────────────────────────────────────────────
  const allClubs = await db.select({ id: clubs.id, name: clubs.name }).from(clubs);
  if (allClubs.length === 0) {
    console.log("[mock-seed] No clubs found — run base seed first.");
    return;
  }
  const clubId = (name: string) => allClubs.find((c) => c.name === name)?.id ?? allClubs[0].id;

  const TREKKERS  = clubId("Tirumala Trekkers");
  const READERS   = clubId("Tirupati Reads");
  const CYCLISTS  = clubId("Tirupati Cyclists");
  const LENS      = clubId("Lens & Light Tirupati");
  const FITNESS   = clubId("Tirupati Fitness Tribe");
  const WRITERS   = clubId("Telugu Writers Circle");
  const SKETCHERS = clubId("Tirupati Sketchers");

  // ── 2. Create mock member users ───────────────────────────────────────────
  const existingUsers = await db.select({ id: users.id }).from(users);
  let memberIds: string[] = [];

  if (existingUsers.length <= 2) {
    console.log("[mock-seed] Creating member users...");
    const pw = await hashPassword("Demo1234@");
    const MOCK_USERS = [
      { firstName: "Arjun",    lastName: "Reddy",    email: "arjun.reddy@example.com",    city: "Tirupati", role: "user" },
      { firstName: "Priya",    lastName: "Sharma",   email: "priya.sharma@example.com",   city: "Tirupati", role: "user" },
      { firstName: "Kiran",    lastName: "Kumar",    email: "kiran.kumar@example.com",    city: "Tirupati", role: "user" },
      { firstName: "Meena",    lastName: "Devi",     email: "meena.devi@example.com",     city: "Tirupati", role: "user" },
      { firstName: "Ravi",     lastName: "Prasad",   email: "ravi.prasad@example.com",    city: "Tirupati", role: "user" },
      { firstName: "Sushma",   lastName: "Goud",     email: "sushma.goud@example.com",    city: "Tirupati", role: "user" },
      { firstName: "Venkat",   lastName: "Rao",      email: "venkat.rao@example.com",     city: "Tirupati", role: "user" },
      { firstName: "Anitha",   lastName: "Nair",     email: "anitha.nair@example.com",    city: "Tirupati", role: "user" },
      { firstName: "Rahul",    lastName: "Verma",    email: "rahul.verma@example.com",    city: "Hyderabad", role: "user" },
      { firstName: "Deepika",  lastName: "Naidu",    email: "deepika.naidu@example.com",  city: "Tirupati", role: "user" },
      { firstName: "Suresh",   lastName: "Babu",     email: "suresh.babu@example.com",    city: "Tirupati", role: "organiser" },
      { firstName: "Lakshmi",  lastName: "Patel",    email: "lakshmi.patel@example.com",  city: "Tirupati", role: "user" },
    ];
    const inserted = await db.insert(users).values(
      MOCK_USERS.map((u) => ({ id: randId(), ...u, passwordHash: pw, quizCompleted: true }))
    ).returning({ id: users.id });
    memberIds = inserted.map((u) => u.id);
    console.log(`[mock-seed] Created ${memberIds.length} users`);
  } else {
    const nonAdmins = await db.select({ id: users.id }).from(users).where(eq(users.role, "user"));
    memberIds = nonAdmins.map((u) => u.id);
    console.log(`[mock-seed] Using ${memberIds.length} existing users`);
  }

  const uid = (i: number) => memberIds[i % memberIds.length];

  // ── 3. Events ─────────────────────────────────────────────────────────────
  const existingEvents = await db.select({ id: events.id }).from(events);
  let eventIds: Record<string, string> = {};

  if (existingEvents.length === 0) {
    console.log("[mock-seed] Creating events...");
    const EVENTS = [
      // Upcoming
      { clubId: TREKKERS,  title: "Talakona Waterfall Trek",      description: "A 12 km trek through dense forest to reach Talakona, the highest waterfall in AP. Breakfast arranged at the falls. Bring water and snacks.",                            locationText: "Alipiri Gate, Tirupati",         startsAt: daysFromNow(5),  endsAt: daysFromNow(5),  maxCapacity: 40, isPublic: true },
      { clubId: READERS,   title: "Maa Oori Katha — Book Meetup", description: "Monthly meetup discussing 'Maa Oori Katha' by Koduri Kausalyadevi. Come prepared with your favourite passage. Light snacks provided.",                                   locationText: "Café Tirupati, TP Area",         startsAt: daysFromNow(8),  endsAt: daysFromNow(8),  maxCapacity: 30, isPublic: true },
      { clubId: CYCLISTS,  title: "Chandragiri Fort Century Ride", description: "60 km group ride to Chandragiri Fort and back. Intermediate level — maintain 18-20 km/h average. Helmet mandatory. Breakfast halt at the fort.",                          locationText: "RTC Bus Stand, Tirupati",        startsAt: daysFromNow(3),  endsAt: daysFromNow(3),  maxCapacity: 25, isPublic: true },
      { clubId: LENS,      title: "Golden Hour Temple Walk",       description: "Photo walk through Govindaraja Swamy temple at golden hour. Best light of the day — bring your best settings and your best eye.",                                            locationText: "Govindaraja Temple Gate",        startsAt: daysFromNow(6),  endsAt: daysFromNow(6),  maxCapacity: 20, isPublic: true },
      { clubId: FITNESS,   title: "5K Fun Run — Republic Day",     description: "Celebrating Republic Day with a community 5K run. All ages welcome. Medals for all finishers. Fruits and water at the finish line.",                                        locationText: "Bairagipatteda Park, Tirupati",  startsAt: daysFromNow(12), endsAt: daysFromNow(12), maxCapacity: 100, isPublic: true },
      { clubId: WRITERS,   title: "Open Mic — Original Works",     description: "Share your original Telugu or English poem, story, or essay. 5 minutes per person. First timers warmly encouraged. No judgement, only support.",                            locationText: "District Library, Tirupati",     startsAt: daysFromNow(15), endsAt: daysFromNow(15), maxCapacity: 50, isPublic: true },
      { clubId: SKETCHERS, title: "Market Sketching Session",      description: "Urban sketching at Balaji Nagar market. Capture the chaos, colour, and life of a busy Indian market. All mediums welcome.",                                                  locationText: "Balaji Nagar Market, Tirupati",  startsAt: daysFromNow(10), endsAt: daysFromNow(10), maxCapacity: 20, isPublic: true },
      { clubId: TREKKERS,  title: "Kapila Theertham Trek + Dip",   description: "A short 6 km trek to the sacred Kapila Theertham waterfall. Swimming allowed in designated areas. Families welcome.",                                                        locationText: "Kapila Theertham, Tirupati",     startsAt: daysFromNow(19), endsAt: daysFromNow(19), maxCapacity: 50, isPublic: true },
      { clubId: CYCLISTS,  title: "Beginner-Friendly City Ride",   description: "20 km ride through Tirupati city. Flat routes, slow pace. Perfect for new cyclists. We provide a safety briefing before the start.",                                          locationText: "RTC Bus Stand, Tirupati",        startsAt: daysFromNow(2),  endsAt: daysFromNow(2),  maxCapacity: 30, isPublic: true },
      // Past
      { clubId: TREKKERS,  title: "Gunjana Waterfall Trek",        description: "Completed! One of our best treks — 18 km round trip with incredible views. 32 members completed the route.",                                                                   locationText: "Alipiri Gate, Tirupati",         startsAt: daysAgo(10), endsAt: daysAgo(10), maxCapacity: 40, isPublic: true },
      { clubId: READERS,   title: "Amrutham Book Discussion",       description: "Completed! Amazing discussion on the classic Telugu novel. 24 members attended.",                                                                                              locationText: "Café Tirupati, TP Area",         startsAt: daysAgo(14), endsAt: daysAgo(14), maxCapacity: 30, isPublic: true },
      { clubId: FITNESS,   title: "Park Bootcamp — New Year",       description: "Completed! 48 members kicked off the new year with a high-energy bootcamp session.",                                                                                           locationText: "Bairagipatteda Park, Tirupati",  startsAt: daysAgo(7),  endsAt: daysAgo(7),  maxCapacity: 60, isPublic: true },
      { clubId: LENS,      title: "Tirumala at Dawn — Photo Walk",  description: "Completed! Captured stunning shots of Tirumala hills at sunrise. 14 photographers attended.",                                                                                  locationText: "Tirumala Hills",                 startsAt: daysAgo(5),  endsAt: daysAgo(5),  maxCapacity: 20, isPublic: true },
      { clubId: SKETCHERS, title: "Temple Sketching Workshop",      description: "Completed! Sketched the architectural details of Govindaraja Swamy temple. Guest mentor joined from Chennai.",                                                                  locationText: "Govindaraja Temple, Tirupati",   startsAt: daysAgo(8),  endsAt: daysAgo(8),  maxCapacity: 15, isPublic: true },
    ];
    const inserted = await db.insert(events).values(EVENTS).returning({ id: events.id, title: events.title });
    for (const e of inserted) eventIds[e.title] = e.id;
    console.log(`[mock-seed] Created ${inserted.length} events`);
  } else {
    const ev = await db.select({ id: events.id, title: events.title }).from(events);
    for (const e of ev) eventIds[e.title] = e.id;
    console.log("[mock-seed] Events already exist, skipping");
  }

  // ── 4. RSVPs ──────────────────────────────────────────────────────────────
  const existingRsvps = await db.select({ id: eventRsvps.id }).from(eventRsvps);
  if (existingRsvps.length === 0 && Object.keys(eventIds).length > 0) {
    console.log("[mock-seed] Creating RSVPs...");
    const allEventIds = Object.values(eventIds);
    const rsvpRows = [];
    for (let i = 0; i < allEventIds.length; i++) {
      const count = 5 + Math.floor(Math.random() * 10);
      for (let j = 0; j < count && j < memberIds.length; j++) {
        rsvpRows.push({
          eventId: allEventIds[i],
          userId: uid(j + i),
          status: "going" as const,
          ticketTypeName: "General",
          paymentStatus: "free",
        });
      }
    }
    await db.insert(eventRsvps).values(rsvpRows);
    console.log(`[mock-seed] Created ${rsvpRows.length} RSVPs`);
  }

  // ── 5. Join requests (approved members) ───────────────────────────────────
  const existingJoins = await db.select({ id: joinRequests.id }).from(joinRequests);
  if (existingJoins.length === 0 && memberIds.length > 0) {
    console.log("[mock-seed] Creating join requests...");
    const memberData = [
      { clubId: TREKKERS,  name: "Arjun Reddy",   phone: "9100000001", userId: uid(0), status: "approved", isFoundingMember: true  },
      { clubId: TREKKERS,  name: "Priya Sharma",  phone: "9100000002", userId: uid(1), status: "approved", isFoundingMember: true  },
      { clubId: TREKKERS,  name: "Kiran Kumar",   phone: "9100000003", userId: uid(2), status: "approved", isFoundingMember: false },
      { clubId: TREKKERS,  name: "Meena Devi",    phone: "9100000004", userId: uid(3), status: "pending",  isFoundingMember: false },
      { clubId: READERS,   name: "Ravi Prasad",   phone: "9100000005", userId: uid(4), status: "approved", isFoundingMember: true  },
      { clubId: READERS,   name: "Sushma Goud",   phone: "9100000006", userId: uid(5), status: "approved", isFoundingMember: false },
      { clubId: READERS,   name: "Venkat Rao",    phone: "9100000007", userId: uid(6), status: "pending",  isFoundingMember: false },
      { clubId: CYCLISTS,  name: "Anitha Nair",   phone: "9100000008", userId: uid(7), status: "approved", isFoundingMember: true  },
      { clubId: CYCLISTS,  name: "Rahul Verma",   phone: "9100000009", userId: uid(8), status: "approved", isFoundingMember: false },
      { clubId: CYCLISTS,  name: "Deepika Naidu", phone: "9100000010", userId: uid(9), status: "approved", isFoundingMember: false },
      { clubId: FITNESS,   name: "Arjun Reddy",   phone: "9100000001", userId: uid(0), status: "approved", isFoundingMember: true  },
      { clubId: FITNESS,   name: "Kiran Kumar",   phone: "9100000003", userId: uid(2), status: "approved", isFoundingMember: false },
      { clubId: FITNESS,   name: "Lakshmi Patel", phone: "9100000011", userId: uid(11), status: "approved", isFoundingMember: false },
      { clubId: LENS,      name: "Priya Sharma",  phone: "9100000002", userId: uid(1), status: "approved", isFoundingMember: true  },
      { clubId: LENS,      name: "Meena Devi",    phone: "9100000004", userId: uid(3), status: "approved", isFoundingMember: false },
      { clubId: WRITERS,   name: "Sushma Goud",   phone: "9100000006", userId: uid(5), status: "approved", isFoundingMember: true  },
      { clubId: WRITERS,   name: "Venkat Rao",    phone: "9100000007", userId: uid(6), status: "approved", isFoundingMember: false },
      { clubId: SKETCHERS, name: "Rahul Verma",   phone: "9100000009", userId: uid(8), status: "approved", isFoundingMember: false },
      { clubId: SKETCHERS, name: "Deepika Naidu", phone: "9100000010", userId: uid(9), status: "pending",  isFoundingMember: false },
    ];

    const clubNameMap: Record<string, string> = {};
    for (const c of allClubs) clubNameMap[c.id] = c.name;

    await db.insert(joinRequests).values(
      memberData.map((m) => ({
        ...m,
        clubName: clubNameMap[m.clubId] ?? "Club",
        markedDone: m.status === "approved",
        answer1: "I've been interested in this hobby for over a year.",
        answer2: "I found this club through a friend's recommendation.",
      }))
    );
    console.log(`[mock-seed] Created ${memberData.length} join requests`);
  }

  // ── 6. Club proposals ─────────────────────────────────────────────────────
  const existingProps = await db.select({ id: clubProposals.id }).from(clubProposals);
  if (existingProps.length === 0 && memberIds.length > 0) {
    console.log("[mock-seed] Creating club proposals...");
    await db.insert(clubProposals).values([
      {
        userId: uid(0),
        clubName: "Tirupati Chess Club",
        category: "Board Games",
        vibe: "competitive",
        shortDesc: "Weekly chess tournaments and casual games for all skill levels.",
        city: "Tirupati",
        schedule: "Every Saturday, 5:00 PM",
        motivation: "There's no chess community in Tirupati and I've been playing for 12 years. Want to create a space for serious players and beginners alike.",
        status: "pending",
        createdAt: daysAgo(3),
      },
      {
        userId: uid(1),
        clubName: "Tirupati Foodies Collective",
        category: "Food",
        vibe: "casual",
        shortDesc: "Exploring Tirupati's best local eateries, street food, and home kitchens.",
        city: "Tirupati",
        schedule: "Every Sunday, 12:00 PM",
        motivation: "Tirupati has incredible food that nobody talks about outside the city. Want to document, celebrate, and share it with fellow food lovers.",
        status: "pending",
        createdAt: daysAgo(5),
      },
      {
        userId: uid(4),
        clubName: "Ragi Runners — Tirupati",
        category: "Running",
        vibe: "casual",
        shortDesc: "5K morning runs for people who want to start running but don't know where to begin.",
        city: "Tirupati",
        schedule: "Monday, Wednesday, Friday — 6:00 AM",
        motivation: "I started running 6 months ago with zero experience. Want to help others start the same journey with a supportive group.",
        status: "pending",
        createdAt: daysAgo(1),
      },
      {
        userId: uid(7),
        clubName: "Tirupati Stargazers",
        category: "Science",
        vibe: "curious",
        shortDesc: "Amateur astronomy — moon watching, planetary observations, and dark-sky drives.",
        city: "Tirupati",
        schedule: "New moon weekends",
        motivation: "Tirumala hills offer some of the darkest skies in AP. Would love to share the magic of the night sky with fellow astronomy nerds.",
        status: "approved",
        reviewNote: "Great niche. Approved for launch. Commission waived for first 6 months.",
        createdAt: daysAgo(12),
      },
    ]);
    console.log("[mock-seed] Created 4 club proposals");
  }

  // ── 7. Platform transactions ───────────────────────────────────────────────
  const existingTx = await db.select({ id: platformTransactions.id }).from(platformTransactions);
  if (existingTx.length === 0 && Object.keys(eventIds).length > 0 && memberIds.length > 0) {
    console.log("[mock-seed] Creating platform transactions...");
    const txEventId = Object.values(eventIds)[0]; // Talakona Trek
    const txClubId = TREKKERS;
    const txRows = memberIds.slice(0, 6).map((userId, i) => ({
      eventId: txEventId,
      rsvpId: randId(),
      clubId: txClubId,
      userId,
      razorpayOrderId: `order_mock${i}_${Date.now()}`,
      razorpayPaymentId: `pay_mock${i}_${Date.now()}`,
      totalAmount: 29900 + i * 100, // ~₹299
      baseAmount: 25000,
      platformFee: 4900 + i * 100,
      currency: "INR",
      status: i < 4 ? "captured" : i === 4 ? "captured" : "failed",
      createdAt: daysAgo(i),
    }));

    // Add a few more across different clubs
    const cyclistEvent = Object.entries(eventIds).find(([k]) => k.includes("Chandragiri") || k.includes("Beginner"));
    if (cyclistEvent) {
      const [, cyclistEventId] = cyclistEvent;
      for (let i = 0; i < 3; i++) {
        txRows.push({
          eventId: cyclistEventId,
          rsvpId: randId(),
          clubId: CYCLISTS,
          userId: uid(i + 2),
          razorpayOrderId: `order_cyc${i}_${Date.now()}`,
          razorpayPaymentId: `pay_cyc${i}_${Date.now()}`,
          totalAmount: 19900,
          baseAmount: 17000,
          platformFee: 2900,
          currency: "INR",
          status: "captured",
          createdAt: daysAgo(i + 2),
        });
      }
    }

    await db.insert(platformTransactions).values(txRows);
    console.log(`[mock-seed] Created ${txRows.length} transactions`);
  }

  // ── 8. Club ratings ───────────────────────────────────────────────────────
  const existingRatings = await db.select({ id: clubRatings.id }).from(clubRatings);
  if (existingRatings.length === 0 && memberIds.length > 0) {
    console.log("[mock-seed] Creating club ratings...");
    const ratingData = [
      { clubId: TREKKERS,  userId: uid(0), rating: 5, review: "Best community in Tirupati. Ravi Anna takes care of every member personally. Never missed a trek since joining!" },
      { clubId: TREKKERS,  userId: uid(1), rating: 5, review: "Absolutely love this group. Beginners are always made to feel welcome. The Talakona trek was life-changing." },
      { clubId: TREKKERS,  userId: uid(4), rating: 4, review: "Great community. Wish there were mid-week events too. But every Sunday is something to look forward to." },
      { clubId: READERS,   userId: uid(3), rating: 5, review: "The best book club I've ever been part of. Diverse book choices, lively discussions. Priya is an amazing host." },
      { clubId: READERS,   userId: uid(5), rating: 4, review: "Love the Telugu book picks. Would love more non-fiction recommendations but overall excellent group." },
      { clubId: CYCLISTS,  userId: uid(7), rating: 5, review: "Safety is taken very seriously here. No one gets left behind. The Chandragiri ride was absolutely stunning." },
      { clubId: CYCLISTS,  userId: uid(8), rating: 4, review: "Great group to ride with. The beginner-friendly routes really helped me build confidence." },
      { clubId: FITNESS,   userId: uid(2), rating: 5, review: "120 members and everyone feels seen. The trainers are certified and super encouraging. Shows up every single day." },
      { clubId: FITNESS,   userId: uid(9), rating: 5, review: "Changed my life. 6 months ago I couldn't run 1 km. Last month I ran 10 km with this group. Incredible community." },
      { clubId: LENS,      userId: uid(1), rating: 5, review: "Anitha ma'am has an incredible eye. The editing workshops are worth the membership alone. Best group for photography!" },
      { clubId: WRITERS,   userId: uid(5), rating: 4, review: "Safe, encouraging space to share your writing. The open mic nights are magical. Telugu literature is celebrated here." },
      { clubId: SKETCHERS, userId: uid(8), rating: 4, review: "Wonderful community of artists. Kiran bhai is patient and supportive. Every session produces something beautiful." },
    ];
    await db.insert(clubRatings).values(ratingData);
    console.log(`[mock-seed] Created ${ratingData.length} ratings`);
  }

  // ── 9. Club announcements ─────────────────────────────────────────────────
  const existingAnnouncements = await db.select({ id: clubAnnouncements.id }).from(clubAnnouncements);
  if (existingAnnouncements.length === 0) {
    console.log("[mock-seed] Creating announcements...");
    // Get admin user id
    const [adminUser] = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin")).limit(1);
    const adminId = adminUser?.id ?? uid(0);

    await db.insert(clubAnnouncements).values([
      {
        clubId: TREKKERS,
        authorUserId: adminId,
        authorName: "Ravi Kumar",
        title: "Talakona Trek — Final Slots Available!",
        body: "Just 8 spots remaining for the Talakona Waterfall Trek on Sunday. Register now to secure your place. We'll share the WhatsApp group link after confirmation. Bring 2L water and wear trekking shoes.",
        isPinned: true,
        createdAt: daysAgo(1),
      },
      {
        clubId: CYCLISTS,
        authorUserId: adminId,
        authorName: "Suresh Reddy",
        title: "Helmet Check — New Rule from Jan 2025",
        body: "Starting this month, we are doing a mandatory helmet check before every ride. No helmet = no ride. No exceptions. We have spare helmets available at the start point for those who need one.",
        isPinned: true,
        createdAt: daysAgo(3),
      },
      {
        clubId: FITNESS,
        authorUserId: adminId,
        authorName: "Suresh Babu",
        title: "Republic Day 5K — Register Now!",
        body: "We're hosting a 5K fun run on Republic Day. All ages welcome — walkers, joggers, and runners. Medals for every finisher. Fruits and water at the finish. Share with friends and family!",
        isPinned: false,
        createdAt: daysAgo(2),
      },
      {
        clubId: READERS,
        authorUserId: adminId,
        authorName: "Priya Sharma",
        title: "March Book Pick — Results!",
        body: "We voted and the March pick is 'Maidanam' by Koduri Kausalyadevi. Please try to finish by the meetup date. PDFs available in the WhatsApp group. Looking forward to a great discussion!",
        isPinned: false,
        createdAt: daysAgo(4),
      },
      {
        clubId: WRITERS,
        authorUserId: adminId,
        authorName: "Lakshmi Naidu",
        title: "Monthly Anthology — Submit by Sunday!",
        body: "The April edition of our anthology is open for submissions. Max 500 words for stories, 30 lines for poems. Both Telugu and English welcome. Submit via WhatsApp or email by Sunday midnight.",
        isPinned: true,
        createdAt: daysAgo(2),
      },
      {
        clubId: LENS,
        authorUserId: adminId,
        authorName: "Anitha Devi",
        title: "Café Exhibition — Brew & Bite, April 15",
        body: "We're hosting our next photo exhibition at Brew & Bite café on April 15. Submit your 3 best prints (6×4 or 5×7) by April 10. All genres welcome — portraits, landscapes, street, macro.",
        isPinned: false,
        createdAt: daysAgo(6),
      },
    ]);
    console.log("[mock-seed] Created 6 announcements");
  }

  // ── 10. Extra club moments (for feed) ────────────────────────────────────
  const existingMoments = await db.select({ id: clubMoments.id }).from(clubMoments);
  if (existingMoments.length < 20 && memberIds.length > 0) {
    console.log("[mock-seed] Adding extra moments for feed...");
    await db.insert(clubMoments).values([
      { clubId: FITNESS,  caption: "45 people at Monday bootcamp! The park was absolutely electric this morning. This is what community looks like 💪", emoji: "🔥", createdAt: daysAgo(1) },
      { clubId: CYCLISTS, caption: "60 km Chandragiri Fort ride done! 18 riders, stunning sunrise views, and not a single puncture. What a morning.", emoji: "⭐", createdAt: daysAgo(1) },
      { clubId: TREKKERS, caption: "First trek of the year — 42 people at Alipiri Gate at 5:30 AM. The energy was something else entirely.", emoji: "🔥", createdAt: daysAgo(2) },
      { clubId: READERS,  caption: "31 members at Saturday's session! Had to pull extra chairs from the café. Best turnout ever.", emoji: "⭐", createdAt: daysAgo(3) },
      { clubId: LENS,     caption: "Golden hour at Govindaraja temple — every shot was a winner today. Photography is the best meditation.", emoji: "⭐", createdAt: daysAgo(4) },
      { clubId: WRITERS,  caption: "Open mic night was pure magic. First-time readers sharing their work aloud. Courage is contagious.", emoji: "heart", createdAt: daysAgo(5) },
      { clubId: SKETCHERS,caption: "Balaji Nagar market: 15 sketchers, 15 completely different views of the same scene. Art is perspective.", emoji: "⭐", createdAt: daysAgo(6) },
    ]);
    console.log("[mock-seed] Added extra moments");
  }

  console.log("[mock-seed] ✅ Mock data seeding complete!");
}
