import { lazy, Suspense, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useLocation, useSearch } from "wouter";
import { LayoutDashboard, Users, Loader2, ShieldCheck, Eye, Users2, FileText, IndianRupee, Settings, ChevronRight, Bell, CalendarDays, BarChart2, ChevronDown, Check } from "lucide-react";
import type { Club, Event, JoinRequest } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

const ORG_CLUB_KEY = "organizer_selected_club_id";

const OverviewTab      = lazy(() => import("./organizer/OverviewTab"));
const InsightsTab      = lazy(() => import("./organizer/InsightsTab"));
const RequestsTab      = lazy(() => import("./organizer/RequestsTab"));
const MembersTab       = lazy(() => import("./organizer/MembersTab"));
const EventsTab        = lazy(() => import("./organizer/EventsTab"));
const ContentTab       = lazy(() => import("./organizer/ContentTab"));
const AnnouncementsTab = lazy(() => import("./organizer/AnnouncementsTab"));
const EditTab          = lazy(() => import("./organizer/EditTab"));
const EarningsTab      = lazy(() => import("./organizer/EarningsTab"));

function TabFallback() {
  return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--terra)" }} />
    </div>
  );
}

type TabKey = "overview" | "people" | "content" | "revenue" | "settings";

function normalizeTab(raw: string | null): TabKey {
  if (!raw) return "overview";
  const legacyMap: Record<string, TabKey> = {
    overview: "overview", insights: "overview",
    requests: "people", members: "people", announcements: "people", broadcast: "people",
    events: "content", content: "content",
    earnings: "revenue", revenue: "revenue",
    edit: "settings", settings: "settings",
  };
  return legacyMap[raw] ?? "overview";
}

type PeopleSection = "requests" | "members" | "broadcast";
type ContentSection = "events" | "faqs" | "schedule" | "moments";

interface TabBarProps {
  activeTab: TabKey;
  setActiveTab: (tab: TabKey) => void;
  isCreator?: boolean;
  pendingCount: number;
}

function OrganizerTabBar({ activeTab, setActiveTab, isCreator, pendingCount }: TabBarProps) {
  const allTabs: { key: TabKey; label: string; icon: React.ElementType }[] = [
    { key: "overview", label: "Home",     icon: Eye },
    { key: "content",  label: "Events",   icon: CalendarDays },
    { key: "people",   label: "Members",  icon: Users2 },
    { key: "revenue",  label: "Earnings", icon: IndianRupee },
    ...(isCreator ? [{ key: "settings" as TabKey, label: "Settings", icon: Settings }] : []),
  ];

  return (
    <div
      className="flex mb-5 overflow-x-auto -mx-4 px-4"
      style={{ borderBottom: "1.5px solid var(--warm-border)", scrollbarWidth: "none" }}
    >
      {allTabs.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          onClick={() => setActiveTab(key)}
          className={`px-4 py-2.5 text-sm font-semibold transition-all whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 -mb-px shrink-0 ${
            activeTab === key
              ? "border-[var(--terra)] text-[var(--terra)]"
              : "border-transparent text-muted-foreground"
          }`}
          data-testid={`tab-organizer-${key}`}
        >
          <Icon className="w-3.5 h-3.5" />
          {label}
          {key === "people" && pendingCount > 0 && (
            <span
              className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-black"
              style={{ background: "var(--terra)" }}
              data-testid="badge-pending-requests"
            >
              {pendingCount}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function AttentionStrip({ pendingCount, nextEvent, onRequestsTap, onEventTap }: {
  pendingCount: number;
  nextEvent: (Event & { rsvpCount: number }) | null;
  onRequestsTap: () => void;
  onEventTap: () => void;
}) {
  if (pendingCount === 0 && !nextEvent) return null;

  const fmtDate = (d: Date) => {
    const now = new Date();
    const diffDays = Math.floor((d.getTime() - now.getTime()) / 86400000);
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";
    return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  };

  return (
    <div className="space-y-2 mb-5" data-testid="section-attention-strip">
      {pendingCount > 0 && (
        <button
          onClick={onRequestsTap}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-[16px] text-left transition-all active:scale-[0.98]"
          style={{ background: "var(--terra)", color: "#000" }}
          data-testid="attention-pending-requests"
        >
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(0,0,0,0.15)" }}>
            <Bell className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-70">Action needed</div>
            <div className="text-sm font-bold mt-0.5 truncate">
              {pendingCount} {pendingCount === 1 ? "person wants" : "people want"} to join
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg" style={{ background: "rgba(0,0,0,0.2)" }}>
              Review
            </span>
            <ChevronRight className="w-4 h-4 opacity-60" />
          </div>
        </button>
      )}

      {nextEvent && (
        <button
          onClick={onEventTap}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-[16px] text-left transition-all active:scale-[0.98]"
          style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
          data-testid="attention-next-event"
        >
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--terra-pale)" }}>
            <CalendarDays className="w-4.5 h-4.5" style={{ width: 18, height: 18, color: "var(--terra)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Next event</div>
            <div className="text-sm font-bold text-foreground mt-0.5 truncate">{nextEvent.title}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">
              {fmtDate(new Date(nextEvent.startsAt))} · {nextEvent.rsvpCount} going
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
        </button>
      )}
    </div>
  );
}

function SegmentedControl<T extends string>({ options, value, onChange }: {
  options: { key: T; label: string; badge?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div
      className="inline-flex w-full mb-4 p-1 rounded-[14px]"
      style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
      data-testid="segmented-control"
    >
      {options.map(({ key, label, badge }) => (
        <button
          key={key}
          onClick={() => onChange(key)}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-[10px] text-xs font-bold transition-all whitespace-nowrap"
          style={value === key
            ? { background: "var(--terra)", color: "#000" }
            : { color: "var(--muted-foreground)" }
          }
          data-testid={`segment-${key}`}
        >
          {label}
          {badge != null && badge > 0 && (
            <span
              className="inline-flex items-center justify-center min-w-[16px] h-[16px] px-1 rounded-full text-[10px] font-bold"
              style={value === key
                ? { background: "rgba(0,0,0,0.25)", color: "#000" }
                : { background: "var(--terra)", color: "#000" }
              }
              data-testid={`badge-segment-${key}`}
            >
              {badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

function OverviewSection({ club, user, setActiveTab, setContentSection, onCreateEvent }: {
  club: Club;
  user: ReturnType<typeof useAuth>["user"];
  setActiveTab: (tab: TabKey) => void;
  setContentSection: (s: ContentSection) => void;
  onCreateEvent: () => void;
}) {
  const [showInsights, setShowInsights] = useState(false);

  const handleOldTabNav = (oldTab: string) => {
    if (["requests", "members", "announcements", "broadcast"].includes(oldTab)) setActiveTab("people");
    else if (oldTab === "events") onCreateEvent();
    else if (oldTab === "content") setActiveTab("content");
    else if (oldTab === "earnings") setActiveTab("revenue");
    else if (oldTab === "edit") setActiveTab("settings");
    else if (oldTab === "insights") setShowInsights(true);
  };

  const handleContentSubSection = (s: "faqs" | "schedule" | "moments") => {
    setContentSection(s);
    setActiveTab("content");
  };

  return (
    <div className="space-y-4" data-testid="section-overview-group">
      {showInsights ? (
        <>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Analytics</span>
            <button
              onClick={() => setShowInsights(false)}
              className="text-xs font-semibold"
              style={{ color: "var(--terra)" }}
              data-testid="button-back-to-overview"
            >
              ← Back
            </button>
          </div>
          <Suspense fallback={<TabFallback />}>
            <InsightsTab clubId={club.id} />
          </Suspense>
        </>
      ) : (
        <>
          <Suspense fallback={<TabFallback />}>
            <OverviewTab
              club={club}
              user={user}
              setActiveTab={handleOldTabNav as any}
              setContentInitialSection={handleContentSubSection}
            />
          </Suspense>
          <button
            onClick={() => setShowInsights(true)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-[14px] text-sm font-semibold transition-all"
            style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", color: "var(--muted-foreground)" }}
            data-testid="button-view-analytics"
          >
            <BarChart2 className="w-4 h-4" />
            View Analytics
          </button>
        </>
      )}
    </div>
  );
}

function PeopleSection({ clubId, club, defaultSection }: {
  clubId: string;
  club: Club;
  defaultSection?: PeopleSection;
}) {
  const [section, setSection] = useState<PeopleSection>(defaultSection ?? "requests");

  const { data: requests = [] } = useQuery<JoinRequest[]>({
    queryKey: ["/api/organizer/join-requests", clubId],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/organizer/join-requests/${clubId}`);
      return res.json();
    },
  });
  const pendingCount = requests.filter(r => r.status === "pending").length;
  const membersCount = requests.filter(r => r.status === "approved").length;

  const segments: { key: PeopleSection; label: string; badge?: number }[] = [
    { key: "requests",  label: "Join Requests",  badge: pendingCount },
    { key: "members",   label: "All Members",    badge: membersCount },
    { key: "broadcast", label: "Announce" },
  ];

  return (
    <div data-testid="section-people">
      <SegmentedControl options={segments} value={section} onChange={setSection} />
      <Suspense fallback={<TabFallback />}>
        {section === "requests"  && <RequestsTab clubId={clubId} club={club} />}
        {section === "members"   && <MembersTab clubId={clubId} />}
        {section === "broadcast" && <AnnouncementsTab clubId={clubId} />}
      </Suspense>
    </div>
  );
}

function ContentSection({ clubId, section, setSection, autoOpenCreate, onAutoOpenConsumed }: {
  clubId: string;
  section: ContentSection;
  setSection: (s: ContentSection) => void;
  autoOpenCreate?: boolean;
  onAutoOpenConsumed?: () => void;
}) {
  const sections: { key: ContentSection; label: string }[] = [
    { key: "events",   label: "Events" },
    { key: "faqs",     label: "FAQs" },
    { key: "schedule", label: "Schedule" },
    { key: "moments",  label: "Moments" },
  ];

  return (
    <div className="space-y-4" data-testid="section-content">
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {sections.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setSection(key)}
            className={`px-4 py-2 text-sm font-semibold transition-all whitespace-nowrap flex-shrink-0 ${
              section === key
                ? "bg-[var(--terra-pale)] text-[var(--terra)] border-[1.5px] border-[rgba(255,255,255,0.15)]"
                : "bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] text-muted-foreground"
            }`}
            style={{ borderRadius: 18 }}
            data-testid={`tab-content-group-${key}`}
          >
            {label}
          </button>
        ))}
      </div>
      <Suspense fallback={<TabFallback />}>
        {section === "events"   && <EventsTab clubId={clubId} autoOpenCreate={autoOpenCreate} onAutoOpenConsumed={onAutoOpenConsumed} />}
        {section === "faqs"     && <ContentTab clubId={clubId} section="faqs" />}
        {section === "schedule" && <ContentTab clubId={clubId} section="schedule" />}
        {section === "moments"  && <ContentTab clubId={clubId} section="moments" />}
      </Suspense>
    </div>
  );
}

export default function Organizer() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const rawTab = new URLSearchParams(searchString).get("tab");
  const [activeTab, setActiveTab] = useState<TabKey>(normalizeTab(rawTab));
  const [selectedClubId, setSelectedClubId] = useState<string | null>(() => {
    try { return localStorage.getItem(ORG_CLUB_KEY); } catch { return null; }
  });
  const [contentSection, setContentSection] = useState<ContentSection>("events");
  const [autoOpenCreateEvent, setAutoOpenCreateEvent] = useState(false);
  const [peopleSectionDefault, setPeopleSectionDefault] = useState<PeopleSection>("requests");
  const [selectorOpen, setSelectorOpen] = useState(false);

  const { data: clubs = [], isLoading, error } = useQuery<Club[]>({
    queryKey: ["/api/organizer/my-clubs"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/organizer/my-clubs");
      return res.json();
    },
    enabled: isAuthenticated,
    retry: false,
  });

  const { data: pendingCounts = [] } = useQuery<{ clubId: string; pendingCount: number }[]>({
    queryKey: ["/api/organizer/my-clubs-pending"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/organizer/my-clubs-pending");
      return res.json();
    },
    enabled: isAuthenticated && clubs.length > 1,
    refetchInterval: 30000,
  });

  const pendingMap = Object.fromEntries(pendingCounts.map(p => [p.clubId, p.pendingCount]));
  const selectedClubIndex = Math.max(0, clubs.findIndex(c => c.id === selectedClubId));
  const club = clubs.length > 0 ? clubs[selectedClubIndex] || clubs[0] : null;

  const { data: pendingData } = useQuery<{ count: number }>({
    queryKey: ["/api/organizer/clubs", club?.id, "pending-count"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/organizer/clubs/${club!.id}/pending-count`);
      return res.json();
    },
    enabled: !!club?.id,
    refetchInterval: 30000,
  });

  const { data: clubEvents = [] } = useQuery<(Event & { rsvpCount: number })[]>({
    queryKey: ["/api/clubs", club?.id, "events"],
    queryFn: async () => {
      const res = await fetch(`/api/clubs/${club!.id}/events`);
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!club?.id,
  });

  const pendingCount = pendingData?.count ?? 0;
  const now = new Date();
  const nextEvent = clubEvents
    .filter(e => !e.isCancelled && new Date(e.startsAt) > now)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0] || null;

  useEffect(() => {
    if (clubs.length > 0 && !selectedClubId) {
      const first = clubs[0];
      setSelectedClubId(first.id);
      try { localStorage.setItem(ORG_CLUB_KEY, first.id); } catch {}
    }
  }, [clubs, selectedClubId]);

  function switchClub(c: Club) {
    setSelectedClubId(c.id);
    try { localStorage.setItem(ORG_CLUB_KEY, c.id); } catch {}
    setActiveTab("overview");
    setSelectorOpen(false);
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "var(--cream)" }}>
        <div className="w-full max-w-sm space-y-4 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", borderRadius: 18 }}>
            <LayoutDashboard className="w-8 h-8" style={{ color: "var(--terra)" }} />
          </div>
          <h1 className="font-display text-2xl font-bold" style={{ color: "var(--terra)" }} data-testid="text-organizer-title">Organizer Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Sign in to access your club dashboard</p>
          <button onClick={() => { window.location.href = "/login"; }} className="w-full rounded-md py-3 text-sm font-semibold text-black" style={{ background: "var(--terra)" }} data-testid="button-organizer-sign-in">Sign In</button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen pb-24" style={{ background: "var(--cream)" }}>
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
          <div className="h-7 w-48 rounded-lg animate-pulse" style={{ background: "var(--warm-border)" }} />
          <div className="h-4 w-32 rounded-lg animate-pulse" style={{ background: "var(--warm-border)" }} />
          <div className="flex gap-2 mt-4">
            {[1,2,3,4,5].map(i => (
              <div key={i} className="h-9 w-20 rounded-[18px] animate-pulse" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            {[1,2,3,4].map(i => (
              <div key={i} className="h-24 rounded-[18px] animate-pulse" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || clubs.length === 0 || !club) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "var(--cream)" }}>
        <div className="w-full max-w-sm space-y-4 text-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", borderRadius: 18 }}>
            <Users className="w-8 h-8 text-muted-foreground" />
          </div>
          <h1 className="font-display text-2xl font-bold" style={{ color: "var(--terra)" }} data-testid="text-no-club-title">No Clubs Yet</h1>
          <p className="text-sm text-muted-foreground mt-1">You aren't managing any clubs yet. Create one or ask a club owner to add you as a co-organizer.</p>
          <button onClick={() => navigate("/create")} className="w-full rounded-md py-3 text-sm font-semibold text-black" style={{ background: "var(--terra)" }} data-testid="button-go-create-club">Start Your Own Tribe</button>
        </div>
      </div>
    );
  }

  const isCreator = user?.id === club.creatorUserId;

  return (
    <div className="min-h-screen pb-24" style={{ background: "var(--cream)" }}>
      <div className="max-w-2xl mx-auto px-4 py-5">

        {/* ── Compact identity bar ── */}
        <div className="mb-4" data-testid="section-identity-bar">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
              style={{ background: club.bgColor || "var(--warm-white)", border: "1.5px solid var(--warm-border)", borderRadius: 12 }}
            >
              {club.emoji}
            </div>
            <div className="flex-1 min-w-0 overflow-hidden">
              <h1
                className="font-display text-base font-bold leading-tight truncate"
                style={{ color: "var(--terra)" }}
                data-testid="text-organizer-dashboard"
              >
                {club.name}
              </h1>
              <div className="flex items-center gap-1 mt-0.5">
                {isCreator ? (
                  <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Creator</span>
                ) : (
                  <div className="flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" style={{ color: "var(--terra)" }} />
                    <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--terra)" }}>Co-organiser</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {clubs.length > 1 && (
            <div className="mt-3 relative" data-testid="section-club-selector">
              <button
                onClick={() => setSelectorOpen(p => !p)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-all"
                style={{ background: "var(--warm-white)", border: `1.5px solid ${selectorOpen ? "var(--terra)" : "var(--warm-border)"}` }}
                data-testid="button-open-club-selector"
              >
                <span className="text-lg leading-none shrink-0">{club.emoji}</span>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-sm font-bold text-foreground truncate leading-tight">{club.name}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider mt-0.5" style={{ color: "var(--muted-warm)" }}>
                    {clubs.length} clubs · tap to switch
                  </p>
                </div>
                {(() => { const p = pendingMap[club.id] ?? 0; return p > 0 ? (
                  <span className="shrink-0 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black" style={{ background: "var(--terra)", color: "black" }} data-testid={`badge-current-pending`}>{p}</span>
                ) : null; })()}
                <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground transition-transform" style={{ transform: selectorOpen ? "rotate(180deg)" : undefined }} />
              </button>

              {selectorOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setSelectorOpen(false)} />
                  <div
                    className="absolute left-0 right-0 top-full mt-1.5 rounded-2xl overflow-hidden z-50"
                    style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", boxShadow: "0 8px 32px rgba(0,0,0,0.18)" }}
                    data-testid="dropdown-club-selector"
                  >
                  <div className="px-4 py-2.5 border-b" style={{ borderColor: "var(--warm-border)" }}>
                    <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "var(--muted-warm)" }}>Your Clubs</p>
                  </div>
                  {clubs.map((c, idx) => {
                    const isActive = c.id === club.id;
                    const pending = pendingMap[c.id] ?? 0;
                    return (
                      <button
                        key={c.id}
                        onClick={() => switchClub(c)}
                        className="w-full flex items-center gap-3 px-4 py-3 text-left transition-all"
                        style={{
                          background: isActive ? "var(--terra-pale)" : "transparent",
                          borderBottom: idx < clubs.length - 1 ? "1px solid var(--warm-border)" : "none",
                        }}
                        data-testid={`button-switch-club-${c.id}`}
                      >
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-xl shrink-0" style={{ background: c.bgColor || "var(--cream)", border: "1px solid var(--warm-border)" }}>
                          {c.emoji}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate" style={{ color: isActive ? "var(--terra)" : "var(--foreground)" }}>{c.name}</p>
                          <p className="text-[11px] mt-0.5 truncate" style={{ color: "var(--muted-warm)" }}>{c.category}</p>
                        </div>
                        {pending > 0 && (
                          <span className="shrink-0 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-black" style={{ background: "var(--terra)", color: "black" }} data-testid={`badge-pending-${c.id}`}>
                            {pending}
                          </span>
                        )}
                        {isActive && <Check className="w-4 h-4 shrink-0" style={{ color: "var(--terra)" }} />}
                      </button>
                    );
                  })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ── Attention strip ── */}
        <AttentionStrip
          pendingCount={pendingCount}
          nextEvent={nextEvent}
          onRequestsTap={() => {
            setPeopleSectionDefault("requests");
            setActiveTab("people");
          }}
          onEventTap={() => {
            setContentSection("events");
            setActiveTab("content");
          }}
        />

        {/* ── Tab bar ── */}
        <OrganizerTabBar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isCreator={isCreator}
          pendingCount={pendingCount}
        />

        {/* ── Tab content ── */}
        {activeTab === "overview" && (
          <OverviewSection
            club={club}
            user={user}
            setActiveTab={setActiveTab}
            setContentSection={setContentSection}
            onCreateEvent={() => {
              setContentSection("events");
              setAutoOpenCreateEvent(true);
              setActiveTab("content");
            }}
          />
        )}
        {activeTab === "people" && (
          <PeopleSection
            key={`${club.id}-${peopleSectionDefault}`}
            clubId={club.id}
            club={club}
            defaultSection={peopleSectionDefault}
          />
        )}
        {activeTab === "content" && (
          <ContentSection
            clubId={club.id}
            section={contentSection}
            setSection={setContentSection}
            autoOpenCreate={autoOpenCreateEvent}
            onAutoOpenConsumed={() => setAutoOpenCreateEvent(false)}
          />
        )}
        {activeTab === "revenue" && (
          <Suspense fallback={<TabFallback />}>
            <EarningsTab club={club} />
          </Suspense>
        )}
        {activeTab === "settings" && isCreator && (
          <Suspense fallback={<TabFallback />}>
            <EditTab club={club} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
