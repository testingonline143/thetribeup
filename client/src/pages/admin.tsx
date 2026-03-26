import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import {
  Shield, ShieldAlert, Users, Activity, Ban, Calendar, MapPin,
  Search, CheckCircle2, XCircle, Building2, UserCheck, ArrowLeft,
  TrendingUp, Camera, MessageSquare, Zap, RotateCcw, ChevronRight,
  BarChart2, Megaphone, Download, X, Vote, Send, Copy, Check,
  IndianRupee, RefreshCw, Clock, AlertCircle, Filter,
  Sparkles, Award, Wallet, CircleDot, Tag, FileText, Percent,
} from "lucide-react";
import { Link } from "wouter";
import { formatDistanceToNow, format } from "date-fns";
import {
  AreaChart, Area, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import type { JoinRequest, Club } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

const avatarColors = ["#C4622D", "#3D6B45", "#C9A84C", "#6B3D8A", "#2D7DC4", "#C43D4A"];
const getAvatarColor = (name: string) => avatarColors[(name.charCodeAt(0) || 0) % avatarColors.length];

interface AdminAnalytics {
  totalUsers: number;
  totalClubs: number;
  activeClubs: number;
  totalEvents: number;
  totalRsvps: number;
  totalCheckins: number;
  totalMoments: number;
  totalComments: number;
  newUsersThisWeek: number;
  newEventsThisWeek: number;
  newJoinsThisWeek: number;
  cityCounts: { city: string; count: number }[];
}

interface AdminUser {
  id: string;
  email: string | null;
  firstName: string | null;
  city: string | null;
  role: string | null;
  createdAt: string | null;
  clubCount: number;
}

interface AdminEvent {
  id: string;
  title: string;
  clubId: string;
  clubName: string;
  clubEmoji: string;
  startsAt: string;
  rsvpCount: number;
  isCancelled: boolean | null;
  maxCapacity: number;
  commissionType: string | null;
  commissionValue: number | null;
  commissionOverrideNote: string | null;
}

interface ActivityFeed {
  recentJoins: { name: string; clubName: string; createdAt: string | null }[];
  recentClubs: { name: string; emoji: string; city: string; createdAt: string | null }[];
  recentEvents: { title: string; clubName: string; startsAt: string }[];
}

interface WeeklyGrowth {
  week: string;
  users: number;
  events: number;
  moments: number;
}

interface UserDetail {
  clubs: { clubId: string; clubName: string; clubEmoji: string; joinedAt: string | null }[];
  events: { id: string; title: string; startsAt: string; clubName: string }[];
  moments: { id: string; caption: string | null; createdAt: string | null }[];
  joinRequests: { clubName: string; status: string; createdAt: string | null }[];
}


function downloadCSV(filename: string, rows: string[][], headers: string[]) {
  const escape = (v: string) => `"${(v ?? "").toString().replace(/"/g, '""')}"`;
  const lines = [headers.map(escape).join(","), ...rows.map(r => r.map(escape).join(","))];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function AdminSetupScreen({ userId }: { userId: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!userId) return;
    navigator.clipboard.writeText(userId).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const steps = [
    { num: "1", text: "Click the Copy button below to copy your Admin ID" },
    { num: "2", text: "Open your environment variables (.env file)" },
    { num: "3", text: "Create a new secret named ADMIN_USER_ID" },
    { num: "4", text: "Paste your Admin ID as the value and save" },
    { num: "5", text: "Restart the app — you'll have full admin access" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "#0A0A0A" }}>
      <div className="w-full max-w-md space-y-4">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-[20px] flex items-center justify-center mx-auto" style={{ background: "#161616" }}>
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-white">One Step to Admin Access</h1>
          <p className="text-sm leading-relaxed" style={{ color: "#555" }}>
            You're signed in. Now set your Admin ID as a secret so only you can access the dashboard.
          </p>
        </div>
        <div className="rounded-[20px] p-5 space-y-3" style={{ background: "#161616" }} data-testid="card-admin-id">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full" style={{ background: "#34d399" }} />
            <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#555" }}>Your Admin ID</span>
          </div>
          {userId ? (
            <>
              <div className="w-full px-4 py-3 rounded-[14px] font-mono text-sm break-all select-all text-white" style={{ background: "#1A1A1A" }} data-testid="text-admin-user-id">{userId}</div>
              <button
                onClick={handleCopy}
                className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold transition-all"
                style={copied ? { background: "#34d399", color: "#000" } : { background: "#fff", color: "#000" }}
                data-testid="button-copy-admin-id"
              >
                {copied ? <><Check className="w-4 h-4" /> Copied!</> : <><Copy className="w-4 h-4" /> Copy Admin ID</>}
              </button>
            </>
          ) : (
            <div className="text-sm text-center py-2" style={{ color: "#555" }}>Loading your ID...</div>
          )}
        </div>
        <div className="rounded-[20px] p-5 space-y-3" style={{ background: "#161616" }}>
          <p className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: "#555" }}>How to activate</p>
          {steps.map((step) => (
            <div key={step.num} className="flex items-start gap-3">
              <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[11px] font-black text-black mt-0.5" style={{ background: "#fff" }}>{step.num}</div>
              <p className="text-sm leading-snug text-white">{step.text}</p>
            </div>
          ))}
        </div>
        <div className="rounded-[16px] p-4 flex items-center gap-3" style={{ background: "#1A1A1A" }}>
          <Shield className="w-4 h-4 shrink-0" style={{ color: "#888" }} />
          <p className="text-xs text-white">The secret name must be exactly: <span className="font-bold font-mono text-white">ADMIN_USER_ID</span></p>
        </div>
        <div className="text-center">
          <a href="/api/logout" className="text-xs" style={{ color: "#444" }}>Not you? Sign out</a>
        </div>
      </div>
    </div>
  );
}

type AdminGroupTab = "overview" | "people" | "clubs-events" | "payments" | "broadcast" | "cities";
type ClubsEventsSection = "clubs" | "events" | "proposals";
type PeopleSection = "users" | "requests";

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  badges,
  testIdPrefix,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  badges?: Partial<Record<T, number>>;
  testIdPrefix?: string;
}) {
  return (
    <div className="flex p-1 rounded-2xl" style={{ background: "#1A1A1A" }}>
      {options.map((opt) => {
        const active = value === opt.key;
        const badge = badges?.[opt.key];
        return (
          <button
            key={opt.key}
            onClick={() => onChange(opt.key)}
            className="flex-1 py-2 rounded-xl text-[12px] font-bold transition-all flex items-center justify-center gap-1.5"
            style={active ? { background: "#2A2A2A", color: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,0.4)" } : { color: "#555" }}
            data-testid={testIdPrefix ? `${testIdPrefix}-${opt.key}` : undefined}
          >
            {opt.label}
            {badge != null && badge > 0 && (
              <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[9px] font-black"
                style={active ? { background: "#fff", color: "#000" } : { background: "#333", color: "#fff" }}>
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default function Admin() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth();
  const [activeGroupTab, setActiveGroupTab] = useState<AdminGroupTab>("overview");
  const [clubsEventsSection, setClubsEventsSection] = useState<ClubsEventsSection>("clubs");
  const [peopleSection, setPeopleSection] = useState<PeopleSection>("users");

  const { data: adminStatus, isLoading: statusLoading } = useQuery<{ configured: boolean; isCurrentUserAdmin: boolean }>({
    queryKey: ["/api/admin/status"],
    enabled: isAuthenticated,
    retry: false,
  });

  const { data: pendingCountData } = useQuery<JoinRequest[]>({
    queryKey: ["/api/admin/join-requests"],
    enabled: isAuthenticated && adminStatus?.isCurrentUserAdmin === true,
    retry: false,
  });
  const pendingCount = (pendingCountData ?? []).filter((r: JoinRequest) => r.status === "pending" && !r.markedDone).length;

  const { data: proposalCountData } = useQuery<{ count: number }>({
    queryKey: ["/api/admin/club-proposals/pending-count"],
    enabled: isAuthenticated && adminStatus?.isCurrentUserAdmin === true,
    retry: false,
  });
  const pendingProposalCount = proposalCountData?.count ?? 0;

  if (authLoading || (isAuthenticated && statusLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#0A0A0A" }}>
        <div className="space-y-3 w-full max-w-sm px-6">
          <Skeleton className="h-8 w-32 rounded-xl" />
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-[20px]" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "#0A0A0A" }}>
        <div className="w-full max-w-xs space-y-6 text-center">
          <div className="w-20 h-20 rounded-[24px] flex items-center justify-center mx-auto" style={{ background: "#1A1A1A" }}>
            <Shield className="w-9 h-9 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white mb-2" data-testid="text-admin-title">Admin</h1>
            <p className="text-sm" style={{ color: "#555" }}>Sign in to access the dashboard</p>
          </div>
          <a href="/api/login?returnTo=/admin"
            className="block w-full rounded-2xl py-4 text-sm font-bold text-black text-center"
            style={{ background: "#fff" }}
            data-testid="button-admin-login"
          >
            Sign In
          </a>
        </div>
      </div>
    );
  }

  if (adminStatus?.configured === false) {
    return <AdminSetupScreen userId={user?.id || ""} />;
  }

  if (adminStatus?.isCurrentUserAdmin === false) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: "#0A0A0A" }}>
        <div className="w-full max-w-xs space-y-4 text-center">
          <div className="w-16 h-16 rounded-[20px] flex items-center justify-center mx-auto" style={{ background: "rgba(220,38,38,0.12)" }}>
            <ShieldAlert className="w-8 h-8" style={{ color: "#dc2626" }} />
          </div>
          <h2 className="text-xl font-black text-white" data-testid="text-access-denied">Access Denied</h2>
          <p className="text-sm" style={{ color: "#555" }}>You don't have admin privileges.</p>
          <Link href="/home" className="inline-block text-sm font-semibold text-white" data-testid="link-go-home">← Go Home</Link>
        </div>
      </div>
    );
  }

  const sectionMeta: Record<AdminGroupTab, { label: string; sub?: string }> = {
    overview:       { label: "Overview",   sub: "Platform health at a glance" },
    people:         { label: "People",     sub: "Users & join requests" },
    "clubs-events": { label: "Clubs",      sub: "Clubs, events & proposals" },
    payments:       { label: "Payments",   sub: "Transactions & commissions" },
    broadcast:      { label: "Broadcast",  sub: "Send platform-wide messages" },
    cities:         { label: "Cities",     sub: "Manage platform cities" },
  };

  const navItems: { key: AdminGroupTab; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; label: string; badge?: number }[] = [
    { key: "overview",     icon: BarChart2,  label: "Overview" },
    { key: "people",       icon: Users,      label: "People",  badge: pendingCount },
    { key: "clubs-events", icon: Building2,  label: "Clubs",   badge: pendingProposalCount },
    { key: "payments",     icon: Wallet,     label: "Payments" },
    { key: "broadcast",    icon: Megaphone,  label: "Broadcast" },
    { key: "cities",       icon: MapPin,     label: "Cities" },
  ];

  const displayName = user?.firstName || user?.email?.split("@")[0] || "Admin";
  const meta = sectionMeta[activeGroupTab];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#0A0A0A" }}>

      {/* ── Top header ── */}
      <div className="sticky top-0 z-40 px-5 pt-5 pb-4" style={{ background: "#0A0A0A", borderBottom: "1px solid #1A1A1A" }}>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest mb-0.5" style={{ color: "#444" }}>TribeUp Admin</p>
            <h1 className="text-[26px] font-black text-white leading-none">{meta.label}</h1>
            <p className="text-[12px] mt-1" style={{ color: "#555" }}>{meta.sub}</p>
          </div>
          <Link href="/home" data-testid="link-admin-home">
            <div className="w-10 h-10 flex items-center justify-center rounded-2xl mt-1 transition-all active:opacity-60" style={{ background: "#1A1A1A" }}>
              <ArrowLeft className="w-4 h-4 text-white" />
            </div>
          </Link>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-y-auto pb-32">
        <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">

          {/* Sub-nav for sections that have sub-tabs */}
          {activeGroupTab === "people" && (
            <SegmentedControl
              options={[{ key: "users" as PeopleSection, label: "Users" }, { key: "requests" as PeopleSection, label: "Requests" }]}
              value={peopleSection}
              onChange={setPeopleSection}
              badges={{ requests: pendingCount }}
              testIdPrefix="tab-admin-people"
            />
          )}
          {activeGroupTab === "clubs-events" && (
            <SegmentedControl
              options={[
                { key: "clubs" as ClubsEventsSection, label: "Clubs" },
                { key: "events" as ClubsEventsSection, label: "Events" },
                { key: "proposals" as ClubsEventsSection, label: "Proposals" },
              ]}
              value={clubsEventsSection}
              onChange={setClubsEventsSection}
              badges={{ proposals: pendingProposalCount }}
              testIdPrefix="tab-admin-clubs"
            />
          )}

          {activeGroupTab === "overview" && <AnalyticsTab />}
          {activeGroupTab === "people" && peopleSection === "users" && <UsersTab />}
          {activeGroupTab === "people" && peopleSection === "requests" && <JoinRequestsTab />}
          {activeGroupTab === "clubs-events" && clubsEventsSection === "clubs" && <ClubsMonitorTab />}
          {activeGroupTab === "clubs-events" && clubsEventsSection === "events" && <EventsTab />}
          {activeGroupTab === "clubs-events" && clubsEventsSection === "proposals" && <ProposalsTab />}
          {activeGroupTab === "payments" && <PaymentsTab />}
          {activeGroupTab === "broadcast" && <BroadcastTab />}
          {activeGroupTab === "cities" && <CitiesTab />}
        </div>
      </div>

      {/* ── Bottom Navigation Bar ── */}
      <div className="fixed bottom-0 left-0 right-0 z-50" style={{ background: "#111", borderTop: "1px solid #1E1E1E" }}>
        <div className="flex max-w-2xl mx-auto">
          {navItems.map((item) => {
            const active = activeGroupTab === item.key;
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                onClick={() => setActiveGroupTab(item.key)}
                className="flex-1 flex flex-col items-center py-3 gap-0.5 relative transition-all active:opacity-60"
                data-testid={`tab-admin-${item.key}`}
              >
                <div className="relative">
                  <Icon
                    className="w-5 h-5"
                    style={{ color: active ? "#fff" : "#444" }}
                  />
                  {item.badge != null && item.badge > 0 && (
                    <span
                      className="absolute -top-1.5 -right-2 min-w-[14px] h-[14px] flex items-center justify-center rounded-full text-[8px] font-black px-[3px]"
                      style={{ background: "#dc2626", color: "#fff" }}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[9px] font-bold tracking-wide" style={{ color: active ? "#fff" : "#444" }}>{item.label}</span>
                {active && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-[2px] rounded-full" style={{ background: "#fff" }} />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color, sub }: { icon: React.ReactNode; label: string; value: number | string; color?: string; sub?: string }) {
  const c = color || "#fff";
  return (
    <div
      className="rounded-[20px] p-4 flex flex-col gap-3"
      style={{ background: "#161616" }}
    >
      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: c + "18" }}>
        <span style={{ color: c }}>{icon}</span>
      </div>
      <div>
        <div className="text-[28px] font-black leading-none text-white">{value}</div>
        <div className="text-[11px] font-semibold mt-1" style={{ color: "#555" }}>{label}</div>
        {sub && <div className="text-[10px] mt-0.5" style={{ color: "#444" }}>{sub}</div>}
      </div>
    </div>
  );
}

function BroadcastModal({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  const broadcastMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/broadcast", { title: title.trim(), message: message.trim(), linkUrl: linkUrl.trim() || undefined });
    },
    onSuccess: async (res) => {
      const data = await res.json();
      toast({ title: `Broadcast sent to ${data.sent} users` });
      onClose();
    },
    onError: () => {
      toast({ title: "Failed to send broadcast", variant: "destructive" });
    },
  });

  const inputStyle = { background: "#1A1A1A", color: "#fff", outline: "none", border: "1px solid #2A2A2A" };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(6px)" }}>
      <div className="w-full max-w-md rounded-[28px] overflow-hidden shadow-2xl" style={{ background: "#161616" }}>
        <div className="px-5 pt-5 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[14px] flex items-center justify-center" style={{ background: "#2A2A2A" }}>
                <Megaphone className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-black text-white text-base">Send Broadcast</h2>
                <p className="text-[11px]" style={{ color: "#555" }}>Notify all platform users</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "#2A2A2A" }} data-testid="button-close-broadcast">
              <X className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>

        <div className="px-5 pb-6 space-y-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider mb-2 block" style={{ color: "#555" }}>Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New city going live!"
              className="w-full px-4 py-3 rounded-[14px] text-sm transition-all"
              style={inputStyle}
              data-testid="input-broadcast-title"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider mb-2 block" style={{ color: "#555" }}>Message *</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your announcement..."
              rows={3}
              className="w-full px-4 py-3 rounded-[14px] text-sm resize-none transition-all"
              style={inputStyle}
              data-testid="input-broadcast-message"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider mb-2 block" style={{ color: "#555" }}>Link <span className="normal-case font-normal tracking-normal">(optional)</span></label>
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-4 py-3 rounded-[14px] text-sm transition-all"
              style={inputStyle}
              data-testid="input-broadcast-link"
            />
          </div>
          <button
            onClick={() => broadcastMutation.mutate()}
            disabled={broadcastMutation.isPending || title.trim().length < 2 || message.trim().length < 5}
            className="w-full rounded-2xl py-4 text-sm font-black text-black flex items-center justify-center gap-2 transition-opacity disabled:opacity-30"
            style={{ background: "#fff" }}
            data-testid="button-send-broadcast"
          >
            <Send className="w-4 h-4" />
            {broadcastMutation.isPending ? "Sending..." : "Send to All Users"}
          </button>
        </div>
      </div>
    </div>
  );
}

function UserDetailDrawer({ userId, user: userRow, onClose }: { userId: string; user: AdminUser; onClose: () => void }) {
  const { data: detail, isLoading } = useQuery<UserDetail>({
    queryKey: ["/api/admin/users", userId, "detail"],
    queryFn: () => fetch(`/api/admin/users/${userId}/detail`).then(r => r.json()),
    enabled: !!userId,
  });

  const statusColor = (s: string) => {
    if (s === "approved") return { bg: "rgba(22,163,74,0.12)", color: "#16a34a" };
    if (s === "rejected") return { bg: "rgba(220,38,38,0.1)", color: "#dc2626" };
    return { bg: "rgba(201,168,76,0.12)", color: "var(--gold)" };
  };

  const initials = (userRow.firstName || userRow.email || "?").charAt(0).toUpperCase();

  return (
    <>
      <div className="fixed inset-0 z-40" style={{ background: "rgba(26,20,16,0.5)", backdropFilter: "blur(2px)" }} onClick={onClose} />
      <div
        className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-sm overflow-y-auto shadow-2xl"
        style={{ background: "#0A0A0A" }}
        data-testid="drawer-user-detail"
      >
        {/* Drawer header */}
        <div className="px-5 pt-6 pb-5" style={{ background: "#161616" }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-black text-lg shrink-0" style={{ background: getAvatarColor(userRow.firstName || userRow.email || "A") }}>
                {initials}
              </div>
              <div>
                <p className="font-black text-white text-base leading-tight">{userRow.firstName || "No Name"}</p>
                <p className="text-[11px] mt-0.5" style={{ color: "#555" }}>{userRow.email || "No email"}</p>
              </div>
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "#2A2A2A" }} data-testid="button-close-drawer">
              <X className="w-4 h-4 text-white" />
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {userRow.city && (
              <span className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full" style={{ background: "#2A2A2A", color: "#888" }}>
                <MapPin className="w-3 h-3" />{userRow.city}
              </span>
            )}
            <span className="text-[11px] px-2.5 py-1 rounded-full font-semibold" style={{ background: "#2A2A2A", color: "#60a5fa" }}>
              {userRow.clubCount} club{userRow.clubCount !== 1 ? "s" : ""}
            </span>
            <span className="text-[11px] px-2.5 py-1 rounded-full capitalize" style={{ background: "#2A2A2A", color: "#888" }}>
              {userRow.role || "user"}
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="p-5 space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
        ) : !detail ? null : (
          <div className="p-5 space-y-6">
            {/* Clubs */}
            <div>
              <h3 className="text-[10px] font-black tracking-wider uppercase mb-3 flex items-center gap-1.5" style={{ color: "#444" }}>
                <Building2 className="w-3.5 h-3.5" /> Clubs Joined ({detail.clubs.length})
              </h3>
              {detail.clubs.length === 0 ? (
                <p className="text-xs" style={{ color: "#444" }}>No clubs joined yet</p>
              ) : (
                <div className="space-y-2">
                  {detail.clubs.map((c) => (
                    <div key={c.clubId} className="flex items-center gap-3 p-3 rounded-[14px]" style={{ background: "#161616" }}>
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-lg" style={{ background: "#2A2A2A" }}>{c.clubEmoji}</div>
                      <div>
                        <p className="text-[13px] font-semibold text-white">{c.clubName}</p>
                        {c.joinedAt && <p className="text-[10px]" style={{ color: "#555" }}>Joined {new Date(c.joinedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Events */}
            <div>
              <h3 className="text-[10px] font-black tracking-wider uppercase mb-3 flex items-center gap-1.5" style={{ color: "#444" }}>
                <Calendar className="w-3.5 h-3.5" /> Events Joined ({detail.events.length})
              </h3>
              {detail.events.length === 0 ? (
                <p className="text-xs" style={{ color: "#444" }}>No sign-ups yet</p>
              ) : (
                <div className="space-y-2">
                  {detail.events.map((e) => (
                    <div key={e.id} className="flex items-start justify-between p-3 rounded-[14px]" style={{ background: "#161616" }}>
                      <div>
                        <p className="text-[13px] font-semibold text-white">{e.title}</p>
                        <p className="text-[10px]" style={{ color: "#555" }}>{e.clubName}</p>
                      </div>
                      <p className="text-[10px] shrink-0 mt-0.5 font-semibold" style={{ color: "#60a5fa" }}>{new Date(e.startsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Moments */}
            {detail.moments.length > 0 && (
              <div>
                <h3 className="text-[10px] font-black tracking-wider uppercase mb-3 flex items-center gap-1.5" style={{ color: "#444" }}>
                  <Camera className="w-3.5 h-3.5" /> Moments ({detail.moments.length})
                </h3>
                <div className="space-y-2">
                  {detail.moments.map((m) => (
                    <div key={m.id} className="p-3 rounded-[14px]" style={{ background: "#161616" }}>
                      <p className="text-[12px] text-white">{m.caption || "No caption"}</p>
                      {m.createdAt && <p className="text-[10px] mt-0.5" style={{ color: "#555" }}>{formatDistanceToNow(new Date(m.createdAt), { addSuffix: true })}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Join History */}
            <div>
              <h3 className="text-[10px] font-black tracking-wider uppercase mb-3 flex items-center gap-1.5" style={{ color: "#444" }}>
                <UserCheck className="w-3.5 h-3.5" /> Join History ({detail.joinRequests.length})
              </h3>
              {detail.joinRequests.length === 0 ? (
                <p className="text-xs" style={{ color: "#444" }}>No requests</p>
              ) : (
                <div className="space-y-2">
                  {detail.joinRequests.map((r, i) => {
                    const ss = statusColor(r.status);
                    return (
                      <div key={i} className="flex items-center justify-between p-3 rounded-[14px]" style={{ background: "#161616" }}>
                        <p className="text-[13px] font-semibold text-white">{r.clubName}</p>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full" style={{ background: ss.bg, color: ss.color }}>{r.status}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function SectionEmptyState({ icon, title, desc }: { icon: React.ReactNode; title: string; desc?: string }) {
  return (
    <div className="text-center py-16 space-y-3">
      <div className="w-14 h-14 rounded-[18px] flex items-center justify-center mx-auto" style={{ background: "#1A1A1A" }}>
        <span style={{ color: "#555" }}>{icon}</span>
      </div>
      <h3 className="font-bold text-base text-white">{title}</h3>
      {desc && <p className="text-sm" style={{ color: "#555" }}>{desc}</p>}
    </div>
  );
}

type StatRowItem = { label: string; value: number; icon: React.ReactNode; color?: string };

function AnalyticsTab() {
  const { data: analytics, isLoading, error } = useQuery<AdminAnalytics>({
    queryKey: ["/api/admin/analytics"],
    retry: false,
  });

  const { data: feed } = useQuery<ActivityFeed>({
    queryKey: ["/api/admin/activity-feed"],
    retry: false,
  });

  const { data: growth } = useQuery<WeeklyGrowth[]>({
    queryKey: ["/api/admin/growth"],
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-[20px]" />)}
        </div>
        <Skeleton className="h-32 rounded-[20px]" />
        <Skeleton className="h-48 rounded-[20px]" />
      </div>
    );
  }

  if (error) return (
    <SectionEmptyState icon={<ShieldAlert className="w-6 h-6" />} title="Access Denied" desc="You don't have admin privileges." />
  );
  if (!analytics) return null;

  return (
    <div className="space-y-3" data-testid="section-analytics">

      {/* ── Primary stats bento ── */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={<Users className="w-4 h-4" />} label="Total Users" value={analytics.totalUsers} color="#60a5fa" />
        <StatCard icon={<Building2 className="w-4 h-4" />} label="Active Clubs" value={analytics.activeClubs} color="#34d399" />
        <StatCard icon={<Calendar className="w-4 h-4" />} label="Total Events" value={analytics.totalEvents} color="#a78bfa" />
        <StatCard icon={<CheckCircle2 className="w-4 h-4" />} label="Total Sign-ups" value={analytics.totalRsvps} color="#fb923c" />
      </div>

      {/* ── Secondary stats row ── */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Check-ins", value: analytics.totalCheckins, color: "#facc15", icon: <Zap className="w-3.5 h-3.5" /> },
          { label: "Moments", value: analytics.totalMoments, color: "#f472b6", icon: <Camera className="w-3.5 h-3.5" /> },
          { label: "Comments", value: analytics.totalComments, color: "#94a3b8", icon: <MessageSquare className="w-3.5 h-3.5" /> },
        ].map(s => (
          <div key={s.label} className="rounded-[18px] p-3.5" style={{ background: "#161616" }}>
            <div className="w-7 h-7 rounded-lg flex items-center justify-center mb-2.5" style={{ background: s.color + "18" }}>
              <span style={{ color: s.color }}>{s.icon}</span>
            </div>
            <div className="text-[22px] font-black text-white leading-none">{s.value}</div>
            <div className="text-[10px] font-semibold mt-1" style={{ color: "#555" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── This Week spotlight ── */}
      <div className="rounded-[20px] p-5" style={{ background: "#161616" }}>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#34d399" }} />
          <span className="text-[10px] font-black tracking-[2px] uppercase text-white">This Week</span>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          {[
            { value: analytics.newUsersThisWeek, label: "New Users", color: "#60a5fa" },
            { value: analytics.newJoinsThisWeek, label: "Members", color: "#34d399" },
            { value: analytics.newEventsThisWeek, label: "Events", color: "#a78bfa" },
          ].map((item) => (
            <div key={item.label}>
              <p className="text-3xl font-black leading-none" style={{ color: item.color }}>+{item.value}</p>
              <p className="text-[11px] mt-2 font-semibold" style={{ color: "#555" }}>{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Growth chart ── */}
      {growth && growth.length > 0 && (
        <div className="rounded-[20px] p-5" style={{ background: "#161616" }} data-testid="card-growth-chart">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-[13px] font-black text-white">Platform Growth</p>
              <p className="text-[11px]" style={{ color: "#555" }}>Last 8 weeks</p>
            </div>
            <div className="flex items-center gap-2">
              {[{ label: "Users", color: "#60a5fa" }, { label: "Events", color: "#a78bfa" }, { label: "Moments", color: "#34d399" }].map(l => (
                <span key={l.label} className="flex items-center gap-1 text-[10px] font-semibold" style={{ color: l.color }}>
                  <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: l.color }} />{l.label}
                </span>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={growth} margin={{ top: 5, right: 0, left: -28, bottom: 0 }}>
              <defs>
                <linearGradient id="gU" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3} /><stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gE" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.3} /><stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gM" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} /><stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="week" tick={{ fontSize: 9, fill: "#444" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 9, fill: "#444" }} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: "#1E1E1E", border: "1px solid #2A2A2A", borderRadius: 12, fontSize: 11, color: "#fff" }}
                labelStyle={{ color: "#aaa", fontWeight: 700 }}
              />
              <Area type="monotone" dataKey="users" stroke="#60a5fa" strokeWidth={2} fill="url(#gU)" dot={false} />
              <Area type="monotone" dataKey="events" stroke="#a78bfa" strokeWidth={2} fill="url(#gE)" dot={false} />
              <Area type="monotone" dataKey="moments" stroke="#34d399" strokeWidth={2} fill="url(#gM)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── City breakdown ── */}
      {analytics.cityCounts.length > 0 && (
        <div className="rounded-[20px] p-5" style={{ background: "#161616" }} data-testid="card-city-breakdown">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-3.5 h-3.5" style={{ color: "#60a5fa" }} />
            <p className="text-[13px] font-black text-white">Clubs by City</p>
          </div>
          <div className="space-y-4">
            {analytics.cityCounts.map((city) => {
              const pct = Math.round((city.count / Math.max(...analytics.cityCounts.map(c => c.count))) * 100);
              return (
                <div key={city.city}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-semibold text-white">{city.city}</span>
                    <span className="text-[11px] font-black" style={{ color: "#60a5fa" }}>{city.count} clubs</span>
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "#222" }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg, #60a5fa, #a78bfa)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Platform Pulse ── */}
      {feed && (
        <div className="rounded-[20px] overflow-hidden" style={{ background: "#161616" }}>
          <div className="flex items-center gap-2 px-5 pt-5 pb-4">
            <Activity className="w-3.5 h-3.5" style={{ color: "#34d399" }} />
            <p className="text-[13px] font-black text-white">Platform Pulse</p>
            <div className="w-1.5 h-1.5 rounded-full animate-pulse ml-0.5" style={{ background: "#34d399" }} />
          </div>

          {[
            {
              icon: <UserCheck className="w-3.5 h-3.5" />, title: "Recent Joins", color: "#34d399",
              items: feed.recentJoins.map((j, i) => (
                <div key={i} className="flex items-start justify-between gap-2 py-2.5" style={{ borderTop: i > 0 ? "1px solid #1E1E1E" : undefined }}>
                  <div>
                    <p className="text-[13px] font-semibold text-white leading-tight">{j.name}</p>
                    <p className="text-[11px] mt-0.5" style={{ color: "#555" }}>{j.clubName}</p>
                  </div>
                  {j.createdAt && <span className="text-[10px] shrink-0" style={{ color: "#444" }}>{formatDistanceToNow(new Date(j.createdAt), { addSuffix: true })}</span>}
                </div>
              )),
              empty: "No joins yet",
            },
            {
              icon: <Building2 className="w-3.5 h-3.5" />, title: "New Clubs", color: "#60a5fa",
              items: feed.recentClubs.map((c, i) => (
                <div key={i} className="flex items-center gap-2.5 py-2.5" style={{ borderTop: i > 0 ? "1px solid #1E1E1E" : undefined }}>
                  <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-lg" style={{ background: "#222" }}>{c.emoji}</div>
                  <div>
                    <p className="text-[13px] font-semibold text-white leading-tight">{c.name}</p>
                    <p className="text-[11px]" style={{ color: "#555" }}>{c.city}</p>
                  </div>
                </div>
              )),
              empty: "No clubs yet",
            },
            {
              icon: <Calendar className="w-3.5 h-3.5" />, title: "New Events", color: "#a78bfa",
              items: feed.recentEvents.map((e, i) => (
                <div key={i} className="flex items-start justify-between gap-2 py-2.5" style={{ borderTop: i > 0 ? "1px solid #1E1E1E" : undefined }}>
                  <div>
                    <p className="text-[13px] font-semibold text-white leading-tight">{e.title}</p>
                    <p className="text-[11px]" style={{ color: "#555" }}>{e.clubName}</p>
                  </div>
                  <span className="text-[11px] font-semibold shrink-0" style={{ color: "#a78bfa" }}>{format(new Date(e.startsAt), "d MMM")}</span>
                </div>
              )),
              empty: "No events yet",
            },
          ].map((section) => (
            <div key={section.title} className="px-5 pb-4">
              <div className="flex items-center gap-1.5 mb-2">
                <span style={{ color: section.color }}>{section.icon}</span>
                <span className="text-[10px] font-black tracking-widest uppercase" style={{ color: section.color }}>{section.title}</span>
              </div>
              <div className="rounded-[14px] px-3" style={{ background: "#1A1A1A" }}>
                {section.items.length > 0 ? section.items : <p className="text-xs py-3" style={{ color: "#444" }}>{section.empty}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BroadcastTab() {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  const broadcastMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/admin/broadcast", { title: title.trim(), message: message.trim(), linkUrl: linkUrl.trim() || undefined });
    },
    onSuccess: async (res) => {
      const data = await res.json();
      toast({ title: `Broadcast sent to ${data.sent} users` });
      setTitle("");
      setMessage("");
      setLinkUrl("");
    },
    onError: () => {
      toast({ title: "Failed to send broadcast", variant: "destructive" });
    },
  });

  const inputStyle = { background: "#1A1A1A", color: "#fff", outline: "none", border: "1px solid #2A2A2A" };

  return (
    <div className="space-y-3" data-testid="section-broadcast">
      {/* Icon header */}
      <div className="flex items-center gap-3 px-1 py-2">
        <div className="w-11 h-11 rounded-[14px] flex items-center justify-center" style={{ background: "#1A1A1A" }}>
          <Megaphone className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-[15px] font-black text-white">Send Broadcast</p>
          <p className="text-[11px]" style={{ color: "#555" }}>Notify all platform users instantly</p>
        </div>
      </div>

      {/* Form card */}
      <div className="rounded-[20px] p-5 space-y-4" style={{ background: "#161616" }}>
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider mb-2 block" style={{ color: "#555" }}>Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. New city going live!"
            className="w-full px-4 py-3 rounded-[14px] text-sm transition-all"
            style={inputStyle}
            data-testid="input-broadcast-title"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider mb-2 block" style={{ color: "#555" }}>Message *</label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your announcement..."
            rows={4}
            className="w-full px-4 py-3 rounded-[14px] text-sm resize-none transition-all"
            style={inputStyle}
            data-testid="input-broadcast-message"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider mb-2 block" style={{ color: "#555" }}>Link <span className="normal-case font-normal tracking-normal">(optional)</span></label>
          <input
            type="text"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://..."
            className="w-full px-4 py-3 rounded-[14px] text-sm transition-all"
            style={inputStyle}
            data-testid="input-broadcast-link"
          />
        </div>
        <button
          onClick={() => broadcastMutation.mutate()}
          disabled={broadcastMutation.isPending || title.trim().length < 2 || message.trim().length < 5}
          className="w-full rounded-2xl py-4 text-sm font-black text-black flex items-center justify-center gap-2 transition-opacity disabled:opacity-30"
          style={{ background: "#fff" }}
          data-testid="button-send-broadcast"
        >
          <Send className="w-4 h-4" />
          {broadcastMutation.isPending ? "Sending..." : "Send to All Users"}
        </button>
      </div>

      <div className="rounded-[16px] p-4" style={{ background: "#1A1A1A" }}>
        <p className="text-[12px] leading-relaxed" style={{ color: "#555" }}>
          Broadcasts are delivered as push notifications to all registered users. Use sparingly for important announcements only.
        </p>
      </div>
    </div>
  );
}

const HEALTH_OPTIONS = [
  { status: "green", label: "Very Active", color: "#16a34a" },
  { status: "yellow", label: "Growing", color: "#C9A84C" },
  { status: "red", label: "Inactive", color: "#dc2626" },
];

function ClubsMonitorTab() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [healthPickerId, setHealthPickerId] = useState<string | null>(null);
  const [commissionPickerId, setCommissionPickerId] = useState<string | null>(null);

  const { data: clubs = [], isLoading, error } = useQuery<Club[]>({
    queryKey: ["/api/admin/clubs"],
    retry: false,
  });

  const deactivateMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("PATCH", `/api/admin/clubs/${id}/deactivate`); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/clubs"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] }); },
  });

  const activateMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("PATCH", `/api/admin/clubs/${id}/activate`); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/clubs"] }); queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] }); },
  });

  const healthMutation = useMutation({
    mutationFn: async ({ id, status, label }: { id: string; status: string; label: string }) => {
      await apiRequest("PATCH", `/api/admin/clubs/${id}/health`, { status, label });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/clubs"] });
      setHealthPickerId(null);
      toast({ title: "Health status updated" });
    },
    onError: () => { toast({ title: "Failed to update health", variant: "destructive" }); },
  });

  if (isLoading) return <div className="space-y-3">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-[18px]" />)}</div>;
  if (error) return <SectionEmptyState icon={<ShieldAlert className="w-6 h-6" />} title="Access Denied" />;

  const q = searchQuery.toLowerCase().trim();
  const filtered = q
    ? clubs.filter(c => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q) || c.city.toLowerCase().includes(q) || (c.organizerName || "").toLowerCase().includes(q))
    : clubs;

  const activeClubs = clubs.filter(c => c.isActive !== false);
  const inactiveClubs = clubs.filter(c => c.isActive === false);

  const healthColor = (status: string | null) => {
    if (status === "green") return "#16a34a";
    if (status === "yellow") return "#C9A84C";
    if (status === "red") return "#dc2626";
    return "#8A7A6A";
  };

  return (
    <div className="space-y-5" data-testid="list-admin-clubs">
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={<Building2 className="w-6 h-6" />} label="Total Clubs" value={clubs.length} />
        <StatCard icon={<Activity className="w-6 h-6" />} label="Active" value={activeClubs.length} color="#16a34a" />
        <StatCard icon={<Ban className="w-6 h-6" />} label="Paused" value={inactiveClubs.length} color="#dc2626" />
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#555" }} />
          <input
            type="text"
            placeholder="Search clubs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl text-sm text-white focus:outline-none"
            style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
            data-testid="input-search-clubs"
          />
        </div>
        <span className="text-xs font-bold whitespace-nowrap px-3 py-2 rounded-xl" style={{ background: "#1A1A1A", color: "#555" }}>{filtered.length}</span>
      </div>

      <div className="space-y-2">
        {filtered.map((club) => {
          const foundingPct = club.foundingTotal && club.foundingTotal > 0
            ? Math.round(((club.foundingTaken ?? 0) / club.foundingTotal) * 100)
            : null;
          const hColor = healthColor(club.healthStatus);

          return (
            <div
              key={club.id}
              className={`rounded-[20px] transition-all ${club.isActive === false ? "opacity-40" : ""}`}
              style={{ background: "#161616" }}
              data-testid={`row-admin-club-${club.id}`}
            >
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <Link href={`/club/${club.id}`}>
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0" style={{ background: club.bgColor || "#1A1A1A" }}>
                      {club.emoji}
                    </div>
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <Link href={`/club/${club.id}`}>
                        <span className="font-bold text-[15px] hover:underline text-white">{club.name}</span>
                      </Link>
                      {/* Health pill */}
                      <button
                        onClick={() => setHealthPickerId(healthPickerId === club.id ? null : club.id)}
                        className="flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full transition-all"
                        style={{ background: hColor + "18", color: hColor, border: `1px solid ${hColor}44` }}
                        data-testid={`button-health-${club.id}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: hColor }} />
                        {club.healthLabel || "Unknown"}
                      </button>
                      {club.isActive === false && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full" style={{ background: "rgba(220,38,38,0.1)", color: "#dc2626" }}>Paused</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] flex-wrap" style={{ color: "#555" }}>
                      <span>{club.category}</span>
                      <span>·</span>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" />{club.memberCount}</span>
                      <span>·</span>
                      <span>{club.organizerName}</span>
                      <span>·</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{club.city}</span>
                    </div>
                    {foundingPct !== null && (
                      <div className="flex items-center gap-2 mt-2">
                        <div className="w-20 h-1.5 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
                          <div className="h-full rounded-full" style={{ width: `${foundingPct}%`, background: foundingPct >= 100 ? "#34d399" : foundingPct >= 50 ? "#facc15" : "#fb923c" }} />
                        </div>
                        <span className="text-[10px] font-semibold" style={{ color: "#555" }}>{club.foundingTaken}/{club.foundingTotal} founding</span>
                      </div>
                    )}
                  </div>
                  <div className="shrink-0">
                    {club.isActive === false ? (
                      <button onClick={() => activateMutation.mutate(club.id)} disabled={activateMutation.isPending} className="text-[11px] font-bold px-3 py-1.5 rounded-full whitespace-nowrap" style={{ background: "rgba(22,163,74,0.12)", color: "#16a34a", border: "1px solid rgba(22,163,74,0.3)" }} data-testid={`button-activate-${club.id}`}>Activate</button>
                    ) : (
                      <button onClick={() => deactivateMutation.mutate(club.id)} disabled={deactivateMutation.isPending} className="text-[11px] font-bold px-3 py-1.5 rounded-full whitespace-nowrap" style={{ background: "rgba(220,38,38,0.08)", color: "#dc2626", border: "1px solid rgba(220,38,38,0.25)" }} data-testid={`button-deactivate-${club.id}`}>Pause</button>
                    )}
                  </div>
                </div>

                {/* Commission + health row */}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <button
                    onClick={() => setCommissionPickerId(commissionPickerId === club.id ? null : club.id)}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-lg transition-all"
                    style={{ background: "#2A2A2A", color: "#a78bfa" }}
                    data-testid={`button-commission-${club.id}`}
                  >
                    {club.commissionSetByAdmin
                      ? club.commissionType === "fixed"
                        ? `₹${((club.commissionValue ?? 0) / 100).toFixed(0)} fixed`
                        : `${((club.commissionValue ?? 700) / 100).toFixed(0)}%`
                      : "7% (default)"}
                  </button>
                </div>

                {/* Commission edit inline */}
                {commissionPickerId === club.id && (
                  <CommissionEditPopover
                    clubId={club.id}
                    currentType={club.commissionType ?? null}
                    currentValue={club.commissionValue ?? null}
                    onSaved={() => setCommissionPickerId(null)}
                  />
                )}

                {/* Health picker */}
                {healthPickerId === club.id && (
                  <div className="flex items-center gap-2 mt-3 pt-3" style={{ borderTop: "1px solid #2A2A2A" }}>
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#444" }}>Health:</span>
                    {HEALTH_OPTIONS.map((opt) => {
                      const isSelected = club.healthStatus === opt.status;
                      return (
                        <button
                          key={opt.status}
                          onClick={() => healthMutation.mutate({ id: club.id, status: opt.status, label: opt.label })}
                          disabled={healthMutation.isPending}
                          className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full transition-all"
                          style={{ background: isSelected ? opt.color + "22" : "#2A2A2A", color: isSelected ? opt.color : "#555", border: `1.5px solid ${isSelected ? opt.color + "66" : "transparent"}` }}
                          data-testid={`button-set-health-${club.id}-${opt.status}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: opt.color }} />
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <SectionEmptyState icon={<Building2 className="w-6 h-6" />} title="No clubs found" desc="Try a different search term" />
      )}
    </div>
  );
}

function UsersTab() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const { toast } = useToast();

  const { data: allUsers = [], isLoading, error } = useQuery<AdminUser[]>({
    queryKey: ["/api/admin/users"],
    retry: false,
  });

  const roleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      await apiRequest("PATCH", `/api/admin/users/${userId}/role`, { role });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] }); toast({ title: "Role updated" }); },
    onError: () => { toast({ title: "Failed to update role", variant: "destructive" }); },
  });

  if (isLoading) return <div className="space-y-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20 rounded-[18px]" />)}</div>;
  if (error) return <SectionEmptyState icon={<ShieldAlert className="w-6 h-6" />} title="Access Denied" />;

  const q = searchQuery.toLowerCase().trim();
  const filteredUsers = q ? allUsers.filter(u => (u.firstName || "").toLowerCase().includes(q) || (u.email || "").toLowerCase().includes(q)) : allUsers;

  const handleExportCSV = () => {
    const headers = ["ID", "Name", "Email", "City", "Role", "Clubs", "Joined"];
    const rows = allUsers.map(u => [
      u.id, u.firstName || "", u.email || "", u.city || "", u.role || "user",
      String(u.clubCount), u.createdAt ? new Date(u.createdAt).toLocaleDateString("en-IN") : "",
    ]);
    downloadCSV("tribeup_users.csv", rows, headers);
  };

  const roles = ["user", "organiser", "admin"] as const;

  return (
    <div className="space-y-4" data-testid="section-admin-users">
      {selectedUser && (
        <UserDetailDrawer userId={selectedUser.id} user={selectedUser} onClose={() => setSelectedUser(null)} />
      )}

      <div className="flex items-center gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#555" }} />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl text-sm text-white focus:outline-none"
            style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
            data-testid="input-search-users"
          />
        </div>
        <span className="text-xs font-bold whitespace-nowrap px-3 py-2 rounded-xl" style={{ background: "#1A1A1A", color: "#555" }}>{filteredUsers.length}</span>
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all"
          style={{ background: "#1A1A1A", color: "#888", border: "1px solid #2A2A2A" }}
          data-testid="button-export-users-csv"
        >
          <Download className="w-3.5 h-3.5" />
          CSV
        </button>
      </div>

      <div className="space-y-2">
        {filteredUsers.map((u) => {
          const avatarColor = getAvatarColor(u.firstName || u.email || "A");
          const currentRole = u.role || "user";
          return (
            <div
              key={u.id}
              className="rounded-[20px] p-4 cursor-pointer transition-all active:opacity-70"
              style={{ background: "#161616" }}
              data-testid={`row-admin-user-${u.id}`}
              onClick={() => setSelectedUser(u)}
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 font-black text-base text-white" style={{ background: avatarColor }}>
                  {(u.firstName || u.email || "?").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-[15px] text-white" data-testid={`text-user-name-${u.id}`}>{u.firstName || "No Name"}</p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap text-[11px]" style={{ color: "#555" }}>
                    {u.email && <span className="truncate max-w-[140px]">{u.email}</span>}
                    {u.city && <span className="flex items-center gap-0.5"><MapPin className="w-2.5 h-2.5" />{u.city}</span>}
                    <span>{u.clubCount} club{u.clubCount !== 1 ? "s" : ""}</span>
                    {u.createdAt && <span>{new Date(u.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}</span>}
                  </div>
                </div>
                {/* Role toggle buttons */}
                <div className="shrink-0 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  {roles.map((role) => {
                    const isActive = currentRole === role;
                    const roleLabel = role === "organiser" ? "Org" : role.charAt(0).toUpperCase() + role.slice(1);
                    return (
                      <button
                        key={role}
                        onClick={() => !isActive && roleMutation.mutate({ userId: u.id, role })}
                        disabled={roleMutation.isPending}
                        className="text-[10px] font-black px-2 py-1 rounded-lg transition-all whitespace-nowrap"
                        style={isActive
                          ? { background: role === "admin" ? "#fff" : "#2A2A2A", color: role === "admin" ? "#000" : "#fff" }
                          : { background: "transparent", color: "#444" }
                        }
                        data-testid={`button-role-${role}-${u.id}`}
                      >
                        {roleLabel}
                      </button>
                    );
                  })}
                  <ChevronRight className="w-4 h-4" style={{ color: "#333" }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredUsers.length === 0 && (
        <SectionEmptyState icon={<Users className="w-6 h-6" />} title={searchQuery ? "No users match" : "No users yet"} desc={searchQuery ? "Try a different search" : undefined} />
      )}
    </div>
  );
}

function EventsTab() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmingCancel, setConfirmingCancel] = useState<string | null>(null);
  const [editingCommission, setEditingCommission] = useState<string | null>(null);
  const [commType, setCommType] = useState<"percentage" | "fixed">("percentage");
  const [commVal, setCommVal] = useState("");
  const [commNote, setCommNote] = useState("");

  const { data: allEvents = [], isLoading, error } = useQuery<AdminEvent[]>({
    queryKey: ["/api/admin/events"],
    retry: false,
  });

  const cancelEventMutation = useMutation({
    mutationFn: async (eventId: string) => { await apiRequest("DELETE", `/api/admin/events/${eventId}`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      setConfirmingCancel(null);
      toast({ title: "Event cancelled" });
    },
    onError: () => { toast({ title: "Failed to cancel event", variant: "destructive" }); },
  });

  const restoreEventMutation = useMutation({
    mutationFn: async (eventId: string) => { await apiRequest("PATCH", `/api/admin/events/${eventId}/restore`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      toast({ title: "Event restored" });
    },
    onError: () => { toast({ title: "Failed to restore event", variant: "destructive" }); },
  });

  const eventCommissionMutation = useMutation({
    mutationFn: async ({ eventId, reset }: { eventId: string; reset?: boolean }) => {
      if (reset) {
        const res = await apiRequest("PATCH", `/api/admin/events/${eventId}/commission`, { reset: true });
        if (!res.ok) throw new Error("Failed to reset");
        return res.json();
      }
      const val = parseInt(commVal);
      if (isNaN(val) || val < 0) throw new Error("Enter a valid value");
      const res = await apiRequest("PATCH", `/api/admin/events/${eventId}/commission`, {
        commissionType: commType,
        commissionValue: val * 100,
        commissionOverrideNote: commNote.trim() || undefined,
      });
      if (!res.ok) { const e = await res.json().catch(() => ({ message: "Failed" })); throw new Error(e.message); }
      return res.json();
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/events"] });
      setEditingCommission(null);
      toast({ title: vars.reset ? "Commission override cleared" : "Event commission override saved" });
    },
    onError: (err: Error) => { toast({ title: "Failed", description: err.message, variant: "destructive" }); },
  });

  if (isLoading) return <div className="space-y-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-20 rounded-[18px]" />)}</div>;
  if (error) return <SectionEmptyState icon={<ShieldAlert className="w-6 h-6" />} title="Access Denied" />;
  if (allEvents.length === 0) return <SectionEmptyState icon={<Calendar className="w-6 h-6" />} title="No events yet" desc="Events will appear here once clubs start organising" />;

  const now = new Date();
  const q = searchQuery.toLowerCase().trim();
  const filtered = q ? allEvents.filter(e => e.title.toLowerCase().includes(q) || e.clubName.toLowerCase().includes(q)) : allEvents;

  return (
    <div className="space-y-4" data-testid="section-admin-events">
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={<Calendar className="w-6 h-6" />} label="Total Events" value={allEvents.length} />
        <StatCard icon={<Activity className="w-6 h-6" />} label="Upcoming" value={allEvents.filter(e => new Date(e.startsAt) > now && !e.isCancelled).length} color="#16a34a" />
        <StatCard icon={<CheckCircle2 className="w-6 h-6" />} label="Total Sign-ups" value={allEvents.reduce((sum, e) => sum + e.rsvpCount, 0)} />
      </div>

      <div className="flex items-center gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: "#555" }} />
          <input
            type="text"
            placeholder="Search events or clubs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-2xl text-sm text-white focus:outline-none"
            style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
            data-testid="input-search-events"
          />
        </div>
        <span className="text-xs font-bold whitespace-nowrap px-3 py-2 rounded-xl" style={{ background: "#1A1A1A", color: "#555" }}>{filtered.length}</span>
      </div>

      <div className="space-y-2">
        {filtered.map((event) => {
          const d = new Date(event.startsAt);
          const isPast = d < now;
          const capacityPct = event.maxCapacity > 0 ? Math.round((event.rsvpCount / event.maxCapacity) * 100) : 0;

          const accentColor = event.isCancelled ? "#dc2626" : isPast ? "#2A2A2A" : "#16a34a";

          return (
            <div
              key={event.id}
              className={`rounded-[20px] transition-all ${event.isCancelled ? "opacity-50" : isPast ? "opacity-70" : ""}`}
              style={{ background: "#161616", borderLeft: `3px solid ${accentColor}` }}
              data-testid={`row-admin-event-${event.id}`}
            >
              <div className="p-4">
                <div className="flex items-start gap-3">
                  {/* Date chip */}
                  <div className="shrink-0 w-11 flex flex-col items-center justify-center rounded-[12px] py-1.5" style={{ background: "#1A1A1A", minHeight: 44 }}>
                    <span className="text-[18px] font-black leading-none text-white">{format(d, "d")}</span>
                    <span className="text-[9px] font-bold uppercase tracking-wide" style={{ color: "#666" }}>{format(d, "MMM")}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <Link href={`/event/${event.id}`}>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-bold text-[14px] hover:underline text-white">{event.title}</span>
                        {event.isCancelled && <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full" style={{ background: "rgba(220,38,38,0.15)", color: "#dc2626" }}>Cancelled</span>}
                        {!event.isCancelled && !isPast && <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full" style={{ background: "rgba(22,163,74,0.15)", color: "#16a34a" }}>Live</span>}
                        {!event.isCancelled && isPast && <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full" style={{ background: "#2A2A2A", color: "#555" }}>Past</span>}
                      </div>
                    </Link>
                    <p className="text-[11px] mb-2" style={{ color: "#555" }}>
                      {event.clubEmoji} {event.clubName} · {format(d, "h:mm a")}
                    </p>
                    {/* RSVP bar */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.min(capacityPct, 100)}%`, background: capacityPct >= 90 ? "#dc2626" : capacityPct >= 60 ? "#facc15" : "#16a34a" }} />
                      </div>
                      <span className="text-[10px] font-semibold shrink-0" style={{ color: "#555" }}>{event.rsvpCount}/{event.maxCapacity}</span>
                    </div>
                  </div>

                  <div className="shrink-0 flex flex-col items-end gap-2">
                    {event.rsvpCount > 0 && event.maxCapacity > 0 && (
                      <div className="text-right">
                        <div className="text-[20px] font-black leading-none font-mono" style={{ color: capacityPct >= 70 ? "#34d399" : "#fb923c" }}>{capacityPct}%</div>
                        <div className="text-[9px]" style={{ color: "#555" }}>filled</div>
                      </div>
                    )}
                    {event.isCancelled && (
                      <button onClick={() => restoreEventMutation.mutate(event.id)} disabled={restoreEventMutation.isPending} className="flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-full whitespace-nowrap" style={{ background: "rgba(22,163,74,0.1)", color: "#16a34a", border: "1px solid rgba(22,163,74,0.3)" }} data-testid={`button-restore-event-${event.id}`}>
                        <RotateCcw className="w-3 h-3" /> Restore
                      </button>
                    )}
                    {!isPast && !event.isCancelled && (
                      confirmingCancel === event.id ? (
                        <div className="flex items-center gap-1">
                          <button onClick={() => cancelEventMutation.mutate(event.id)} disabled={cancelEventMutation.isPending} className="text-[10px] font-bold px-2.5 py-1.5 rounded-full whitespace-nowrap" style={{ background: "rgba(220,38,38,0.1)", color: "#dc2626", border: "1px solid rgba(220,38,38,0.3)" }} data-testid={`button-confirm-cancel-event-${event.id}`}>{cancelEventMutation.isPending ? "..." : "Confirm"}</button>
                          <button onClick={() => setConfirmingCancel(null)} className="text-[10px] font-bold px-2.5 py-1.5 rounded-full whitespace-nowrap" style={{ background: "#2A2A2A", color: "#888" }} data-testid={`button-undo-cancel-event-${event.id}`}>Back</button>
                        </div>
                      ) : (
                        <button onClick={() => setConfirmingCancel(event.id)} className="text-[10px] font-bold px-2.5 py-1.5 rounded-full whitespace-nowrap" style={{ background: "rgba(220,38,38,0.08)", color: "#dc2626", border: "1px solid rgba(220,38,38,0.2)" }} data-testid={`button-cancel-event-${event.id}`}>Cancel</button>
                      )
                    )}
                    <button
                      onClick={() => {
                        if (editingCommission === event.id) { setEditingCommission(null); return; }
                        setCommType((event.commissionType as "percentage" | "fixed") ?? "percentage");
                        setCommVal(event.commissionValue != null ? String(event.commissionValue / 100) : "");
                        setCommNote(event.commissionOverrideNote ?? "");
                        setEditingCommission(event.id);
                      }}
                      className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1.5 rounded-full whitespace-nowrap transition-all"
                      style={event.commissionType
                        ? { background: "rgba(167,139,250,0.1)", color: "#a78bfa" }
                        : { background: "#1A1A1A", color: "#555" }}
                      data-testid={`button-commission-event-${event.id}`}
                    >
                      <Percent className="w-2.5 h-2.5" />
                      {event.commissionType ? (event.commissionType === "fixed" ? `₹${(event.commissionValue! / 100).toFixed(0)} fixed` : `${(event.commissionValue! / 100).toFixed(0)}%`) : "Set fee"}
                    </button>
                  </div>
                </div>

                {editingCommission === event.id && (
                  <div className="mt-3 pt-3 border-t" style={{ borderColor: "#2A2A2A" }}>
                    <div className="flex items-center gap-2 mb-2">
                      <Percent className="w-3 h-3" style={{ color: "#a78bfa" }} />
                      <span className="text-[11px] font-bold text-white">Commission Override</span>
                      {event.commissionType && (
                        <button
                          onClick={() => eventCommissionMutation.mutate({ eventId: event.id, reset: true })}
                          disabled={eventCommissionMutation.isPending}
                          className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-lg"
                          style={{ background: "rgba(220,38,38,0.1)", color: "#f87171" }}
                          data-testid={`button-reset-commission-${event.id}`}
                        >
                          Reset to club default
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2 mb-2 flex-wrap">
                      <div className="flex rounded-xl overflow-hidden" style={{ background: "#1A1A1A" }}>
                        <button onClick={() => setCommType("percentage")} className="px-3 py-1.5 text-[11px] font-bold transition-all" style={commType === "percentage" ? { background: "#fff", color: "#000" } : { color: "#555" }} data-testid={`button-evcomm-pct-${event.id}`}>%</button>
                        <button onClick={() => setCommType("fixed")} className="px-3 py-1.5 text-[11px] font-bold transition-all" style={commType === "fixed" ? { background: "#fff", color: "#000" } : { color: "#555" }} data-testid={`button-evcomm-fixed-${event.id}`}>₹</button>
                      </div>
                      <input
                        type="number"
                        value={commVal}
                        onChange={e => setCommVal(e.target.value)}
                        placeholder={commType === "percentage" ? "e.g. 5" : "e.g. 50"}
                        className="w-24 px-3 py-1.5 rounded-xl text-xs font-semibold text-white focus:outline-none"
                        style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                        data-testid={`input-evcomm-val-${event.id}`}
                      />
                      <input
                        type="text"
                        value={commNote}
                        onChange={e => setCommNote(e.target.value)}
                        placeholder="Note (optional)"
                        className="flex-1 min-w-[120px] px-3 py-1.5 rounded-xl text-xs font-semibold text-white focus:outline-none"
                        style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                        data-testid={`input-evcomm-note-${event.id}`}
                      />
                      <button
                        onClick={() => eventCommissionMutation.mutate({ eventId: event.id })}
                        disabled={eventCommissionMutation.isPending || !commVal}
                        className="px-4 py-1.5 rounded-xl text-xs font-bold transition-all disabled:opacity-30 text-black"
                        style={{ background: "#fff" }}
                        data-testid={`button-evcomm-save-${event.id}`}
                      >
                        {eventCommissionMutation.isPending ? "Saving..." : "Save Override"}
                      </button>
                    </div>
                    <p className="text-[10px]" style={{ color: "#555" }}>
                      This overrides the club-level commission rate only for this event.
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

type AdminJoinRequest = JoinRequest & { clubCreatorUserId?: string | null };

function JoinRequestsTab() {
  const { toast } = useToast();
  const { user: currentUser } = useAuth();

  const { data: requests = [], isLoading, error } = useQuery<AdminJoinRequest[]>({
    queryKey: ["/api/admin/join-requests"],
    retry: false,
  });

  const markDoneMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("PATCH", `/api/admin/join-requests/${id}/done`); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/admin/join-requests"] }); },
  });

  const approveMutation = useMutation({
    mutationFn: async ({ id, clubId }: { id: string; clubId: string }) => {
      await apiRequest("POST", `/api/admin/join-requests/${id}/approve`, { clubId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/join-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/analytics"] });
      toast({ title: "Request approved" });
    },
    onError: () => { toast({ title: "Failed to approve", variant: "destructive" }); },
  });

  const rejectMutation = useMutation({
    mutationFn: async (id: string) => { await apiRequest("POST", `/api/admin/join-requests/${id}/reject`); },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/join-requests"] });
      toast({ title: "Request rejected" });
    },
    onError: () => { toast({ title: "Failed to reject", variant: "destructive" }); },
  });

  if (isLoading) return <div className="space-y-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24 rounded-[18px]" />)}</div>;
  if (error) return <SectionEmptyState icon={<ShieldAlert className="w-6 h-6" />} title="Access Denied" />;
  if (requests.length === 0) return <SectionEmptyState icon={<UserCheck className="w-6 h-6" />} title="No join requests yet" desc="When users apply to join clubs, they'll appear here" />;

  const handleExportCSV = () => {
    const headers = ["Name", "Phone", "Club", "Status", "Date"];
    const rows = requests.map(r => [
      r.name || "", r.phone || "", r.clubName || "", r.status || "",
      r.createdAt ? new Date(r.createdAt).toLocaleDateString("en-IN") : "",
    ]);
    downloadCSV("tribeup_join_requests.csv", rows, headers);
  };

  const pending = requests.filter(r => r.status === "pending" && !r.markedDone);
  const rest = requests.filter(r => r.status !== "pending" || r.markedDone);

  const statusStyle = (status: string) => {
    if (status === "approved") return { bg: "rgba(22,163,74,0.12)", color: "#16a34a" };
    if (status === "rejected") return { bg: "rgba(220,38,38,0.1)", color: "#dc2626" };
    return { bg: "rgba(201,168,76,0.12)", color: "var(--gold)" };
  };

  const renderRequest = (req: AdminJoinRequest) => {
    const ss = statusStyle(req.status);
    const isPending = req.status === "pending" && !req.markedDone;
    const isOwnClub = currentUser?.id && req.clubCreatorUserId === currentUser.id;

    return (
      <div
        key={req.id}
        className={`rounded-[20px] transition-all ${req.markedDone ? "opacity-40" : ""}`}
        style={{
          background: "#161616",
          borderLeft: isPending ? "3px solid #60a5fa" : "3px solid #2A2A2A",
        }}
        data-testid={`row-join-request-${req.id}`}
      >
        <div className="p-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 font-black text-sm text-white" style={{ background: "#2A2A2A" }}>
              {(req.name || "?").charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                <span className="font-bold text-[14px] text-white" data-testid={`text-join-name-${req.id}`}>{req.name}</span>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full" style={{ background: ss.bg, color: ss.color }}>{req.status}</span>
                {req.markedDone && <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full" style={{ background: "#2A2A2A", color: "#555" }}>Done</span>}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]" style={{ color: "#555" }}>
                <span data-testid={`text-join-phone-${req.id}`}>{req.phone}</span>
                <span>·</span>
                <span className="font-semibold text-white" data-testid={`text-join-club-${req.id}`}>{req.clubName}</span>
                <span>·</span>
                <span>{req.createdAt ? new Date(req.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}</span>
              </div>
            </div>
          </div>

          {isPending && isOwnClub && (
            <div className="flex items-center gap-2 mt-3">
              <button
                onClick={() => approveMutation.mutate({ id: req.id, clubId: req.clubId })}
                disabled={approveMutation.isPending}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-2xl font-bold text-sm transition-all active:opacity-70 disabled:opacity-40"
                style={{ background: "rgba(52,211,153,0.12)", color: "#34d399" }}
                data-testid={`button-approve-${req.id}`}
              >
                <CheckCircle2 className="w-4 h-4" /> Approve
              </button>
              <button
                onClick={() => rejectMutation.mutate(req.id)}
                disabled={rejectMutation.isPending}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-2xl font-bold text-sm transition-all active:opacity-70 disabled:opacity-40"
                style={{ background: "rgba(220,38,38,0.1)", color: "#f87171" }}
                data-testid={`button-reject-${req.id}`}
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
            </div>
          )}

          {isPending && !isOwnClub && (
            <div className="mt-3 px-1">
              <span className="text-[11px]" style={{ color: "#444" }}>Managed by the club's organizer</span>
            </div>
          )}

          {!req.markedDone && req.status !== "pending" && (
            <div className="mt-3">
              <button
                onClick={() => markDoneMutation.mutate(req.id)}
                disabled={markDoneMutation.isPending}
                className="text-[11px] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap"
                style={{ background: "#2A2A2A", color: "#888" }}
                data-testid={`button-mark-done-${req.id}`}
              >
                Mark Done
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5" data-testid="list-join-requests">
      <div className="flex justify-end">
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all"
          style={{ background: "#1A1A1A", color: "#888", border: "1px solid #2A2A2A" }}
          data-testid="button-export-requests-csv"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {pending.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "#fb923c" }}>Needs Action</span>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full text-white" style={{ background: "#e53e3e" }}>{pending.length}</span>
          </div>
          <div className="space-y-2">{pending.map(renderRequest)}</div>
        </div>
      )}
      {rest.length > 0 && (
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider mb-3 block" style={{ color: "#555" }}>All Requests</span>
          <div className="space-y-2">{rest.map(renderRequest)}</div>
        </div>
      )}
    </div>
  );
}

interface Proposal {
  id: string;
  userId: string;
  clubName: string;
  category: string;
  vibe: string;
  shortDesc: string;
  city: string;
  schedule: string;
  motivation: string;
  status: string;
  reviewNote: string | null;
  createdAt: string | null;
  userName: string | null;
  userEmail: string | null;
}

function CommissionEditPopover({
  clubId,
  currentType,
  currentValue,
  onSaved,
}: {
  clubId: string;
  currentType: string | null;
  currentValue: number | null;
  onSaved?: () => void;
}) {
  const { toast } = useToast();
  const [type, setType] = useState<"percentage" | "fixed">(currentType === "fixed" ? "fixed" : "percentage");
  const [rawValue, setRawValue] = useState(() => {
    if (currentValue === null) return "";
    if (currentType === "percentage") return String(Math.round(currentValue / 100));
    return String(Math.round(currentValue / 100));
  });
  const [note, setNote] = useState("");

  const updateMutation = useMutation({
    mutationFn: async () => {
      const numVal = parseFloat(rawValue);
      if (isNaN(numVal) || numVal < 0) throw new Error("Invalid value");
      const commissionValue = type === "percentage" ? Math.round(numVal * 100) : Math.round(numVal * 100);
      const res = await apiRequest("PATCH", `/api/admin/clubs/${clubId}/commission`, {
        commissionType: type,
        commissionValue,
        commissionNote: note || undefined,
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({ message: "Failed" }));
        throw new Error(e.message);
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/clubs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/payments"] });
      toast({ title: "Commission updated" });
      onSaved?.();
    },
    onError: (e: Error) => toast({ title: "Failed to update", description: e.message, variant: "destructive" }),
  });

  const suffix = type === "percentage" ? "%" : "₹";
  const placeholder = type === "percentage" ? "e.g. 7" : "e.g. 10";

  return (
    <div className="rounded-[16px] p-3 space-y-2.5 mt-2" style={{ background: "#1A1A1A" }} data-testid="commission-edit-popover">
      <div className="flex rounded-xl overflow-hidden" style={{ background: "#0A0A0A" }}>
        <button
          onClick={() => setType("percentage")}
          className={`flex-1 py-1.5 text-xs font-bold transition-all rounded-xl`}
          style={type === "percentage" ? { background: "#fff", color: "#000" } : { color: "#555" }}
          data-testid="button-commission-type-percentage"
        >Percentage</button>
        <button
          onClick={() => setType("fixed")}
          className={`flex-1 py-1.5 text-xs font-bold transition-all rounded-xl`}
          style={type === "fixed" ? { background: "#fff", color: "#000" } : { color: "#555" }}
          data-testid="button-commission-type-fixed"
        >Fixed</button>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min="0"
          step="0.5"
          value={rawValue}
          onChange={e => setRawValue(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-xl text-sm text-white focus:outline-none"
          style={{ background: "#0A0A0A", border: "1px solid #2A2A2A" }}
          data-testid="input-commission-value"
        />
        <span className="text-sm font-bold" style={{ color: "#888" }}>{suffix}</span>
      </div>
      <input
        type="text"
        value={note}
        onChange={e => setNote(e.target.value)}
        placeholder="Optional note (internal)..."
        className="w-full px-3 py-1.5 rounded-xl text-xs text-white focus:outline-none"
        style={{ background: "#0A0A0A", border: "1px solid #2A2A2A" }}
        data-testid="input-commission-note"
      />
      <button
        onClick={() => updateMutation.mutate()}
        disabled={updateMutation.isPending || !rawValue}
        className="w-full py-2 rounded-xl text-xs font-bold text-black disabled:opacity-30"
        style={{ background: "#fff" }}
        data-testid="button-save-commission"
      >
        {updateMutation.isPending ? "Saving..." : "Save Commission"}
      </button>
    </div>
  );
}

function suggestCommission(city: string): { type: "percentage" | "fixed"; value: number; label: string } {
  const lower = city.toLowerCase();
  if (["tirupati", "nellore", "guntur", "warangal"].some(c => lower.includes(c))) {
    return { type: "fixed", value: 10, label: `Suggested for ${city}: ₹10 fixed` };
  }
  if (["vijayawada", "vizag", "coimbatore"].some(c => lower.includes(c))) {
    return { type: "percentage", value: 7, label: `Suggested for ${city}: 7%` };
  }
  if (["kochi", "bengaluru"].some(c => lower.includes(c))) {
    return { type: "percentage", value: 10, label: `Suggested for ${city}: 10%` };
  }
  if (["chennai", "hyderabad"].some(c => lower.includes(c))) {
    return { type: "percentage", value: 15, label: `Suggested for ${city}: 15%` };
  }
  return { type: "percentage", value: 7, label: "Default rate: 7%" };
}

function ProposalsTab() {
  const { toast } = useToast();
  const [rejectNote, setRejectNote] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commissionStep, setCommissionStep] = useState<Record<string, { type: "percentage" | "fixed"; value: string; note: string }>>({});

  const { data: proposals = [], isLoading } = useQuery<Proposal[]>({
    queryKey: ["/api/admin/club-proposals"],
  });

  const approveMutation = useMutation({
    mutationFn: ({ id, commissionType, commissionValue, commissionNote }: { id: string; commissionType: string; commissionValue: number; commissionNote?: string }) =>
      apiRequest("PATCH", `/api/admin/club-proposals/${id}`, { status: "approved", commissionType, commissionValue, commissionNote }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/club-proposals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/club-proposals/pending-count"] });
      toast({ title: "Proposal approved", description: "Club created and user promoted to organiser." });
    },
    onError: () => toast({ title: "Error", description: "Failed to approve proposal", variant: "destructive" }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reviewNote }: { id: string; reviewNote?: string }) =>
      apiRequest("PATCH", `/api/admin/club-proposals/${id}`, { status: "rejected", reviewNote }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/club-proposals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/club-proposals/pending-count"] });
      toast({ title: "Proposal rejected" });
    },
    onError: () => toast({ title: "Error", description: "Failed to reject proposal", variant: "destructive" }),
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-[18px]" />)}
      </div>
    );
  }

  const pending = proposals.filter(p => p.status === "pending");
  const reviewed = proposals.filter(p => p.status !== "pending");

  const statusBadge = (status: string) => {
    const cfg: Record<string, { bg: string; color: string; label: string }> = {
      pending: { bg: "rgba(251,191,36,0.15)", color: "#92400e", label: "Pending" },
      approved: { bg: "rgba(22,163,74,0.12)", color: "#15803d", label: "Approved" },
      rejected: { bg: "rgba(239,68,68,0.12)", color: "#dc2626", label: "Rejected" },
    };
    const c = cfg[status] || cfg.pending;
    return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold" style={{ background: c.bg, color: c.color }}>{c.label}</span>;
  };

  const renderProposal = (p: Proposal) => {
    const isExpanded = expandedId === p.id;
    return (
      <div
        key={p.id}
        className="rounded-[20px] p-4 space-y-3"
        style={{ background: "#161616" }}
        data-testid={`admin-proposal-${p.id}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-base text-white">{p.clubName}</h3>
              {statusBadge(p.status)}
            </div>
            <p className="text-xs mt-1" style={{ color: "#555" }}>
              by {p.userName || "Unknown"} ({p.userEmail || "no email"})
              {p.createdAt && <> &middot; {formatDistanceToNow(new Date(p.createdAt), { addSuffix: true })}</>}
            </p>
          </div>
          <button
            onClick={() => {
              if (isExpanded) {
                setExpandedId(null);
              } else {
                setExpandedId(p.id);
                if (p.status === "pending" && !commissionStep[p.id]) {
                  const suggestion = suggestCommission(p.city);
                  setCommissionStep(prev => ({ ...prev, [p.id]: { type: suggestion.type, value: String(suggestion.value), note: "" } }));
                }
              }
            }}
            className="p-1"
            data-testid={`toggle-proposal-${p.id}`}
          >
            <ChevronRight className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-90" : ""}`} style={{ color: "#444" }} />
          </button>
        </div>

        {isExpanded && (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl p-2" style={{ background: "#1A1A1A" }}>
                <span className="block font-bold mb-0.5" style={{ color: "#555" }}>Category</span>
                <span className="text-white">{p.category}</span>
              </div>
              <div className="rounded-xl p-2" style={{ background: "#1A1A1A" }}>
                <span className="block font-bold mb-0.5" style={{ color: "#555" }}>Vibe</span>
                <span className="capitalize text-white">{p.vibe}</span>
              </div>
              <div className="rounded-xl p-2" style={{ background: "#1A1A1A" }}>
                <span className="block font-bold mb-0.5" style={{ color: "#555" }}>City</span>
                <span className="text-white">{p.city}</span>
              </div>
            </div>
            <div className="text-xs rounded-xl p-2" style={{ background: "#1A1A1A" }}>
              <span className="block font-bold mb-0.5" style={{ color: "#555" }}>Description</span>
              <span className="text-white">{p.shortDesc}</span>
            </div>
            <div className="text-xs rounded-xl p-2" style={{ background: "#1A1A1A" }}>
              <span className="block font-bold mb-0.5" style={{ color: "#555" }}>Schedule</span>
              <span className="text-white">{p.schedule}</span>
            </div>
            <div className="text-xs rounded-xl p-2" style={{ background: "#1A1A1A" }}>
              <span className="block font-bold mb-0.5" style={{ color: "#555" }}>Motivation</span>
              <span className="text-white">{p.motivation}</span>
            </div>

            {p.status === "pending" && (
              <div className="space-y-2 pt-2">
                {commissionStep[p.id] ? (
                  <div className="rounded-[16px] p-3 space-y-2.5" style={{ background: "#1A1A1A" }} data-testid={`commission-step-${p.id}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#34d399" }}>Commission Settings</span>
                      <button onClick={() => setCommissionStep(prev => { const n = { ...prev }; delete n[p.id]; return n; })} className="text-[10px]" style={{ color: "#555" }}>Cancel</button>
                    </div>
                    <div className="rounded-xl px-3 py-1.5 text-[11px] font-semibold" style={{ background: "rgba(52,211,153,0.1)", color: "#34d399" }}>
                      💡 {suggestCommission(p.city).label}
                    </div>
                    <div className="flex rounded-xl overflow-hidden" style={{ background: "#0A0A0A" }}>
                      <button
                        onClick={() => setCommissionStep(prev => ({ ...prev, [p.id]: { ...prev[p.id], type: "percentage" } }))}
                        className="flex-1 py-1.5 text-xs font-bold rounded-xl transition-all"
                        style={commissionStep[p.id].type === "percentage" ? { background: "#fff", color: "#000" } : { color: "#555" }}
                        data-testid={`button-commission-percentage-${p.id}`}
                      >%</button>
                      <button
                        onClick={() => setCommissionStep(prev => ({ ...prev, [p.id]: { ...prev[p.id], type: "fixed" } }))}
                        className="flex-1 py-1.5 text-xs font-bold rounded-xl transition-all"
                        style={commissionStep[p.id].type === "fixed" ? { background: "#fff", color: "#000" } : { color: "#555" }}
                        data-testid={`button-commission-fixed-${p.id}`}
                      >₹ Fixed</button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={commissionStep[p.id].value}
                        onChange={e => setCommissionStep(prev => ({ ...prev, [p.id]: { ...prev[p.id], value: e.target.value } }))}
                        placeholder={commissionStep[p.id].type === "percentage" ? "e.g. 7" : "e.g. 10"}
                        className="flex-1 px-3 py-2 rounded-xl text-sm text-white focus:outline-none"
                        style={{ background: "#0A0A0A", border: "1px solid #2A2A2A" }}
                        data-testid={`input-commission-value-${p.id}`}
                      />
                      <span className="text-sm font-bold" style={{ color: "#888" }}>{commissionStep[p.id].type === "percentage" ? "%" : "₹"}</span>
                    </div>
                    <input
                      type="text"
                      value={commissionStep[p.id].note}
                      onChange={e => setCommissionStep(prev => ({ ...prev, [p.id]: { ...prev[p.id], note: e.target.value } }))}
                      placeholder="Internal note (optional)..."
                      className="w-full px-3 py-1.5 rounded-xl text-xs text-white focus:outline-none"
                      style={{ background: "#0A0A0A", border: "1px solid #2A2A2A" }}
                      data-testid={`input-commission-note-${p.id}`}
                    />
                    <button
                      onClick={() => {
                        const cs = commissionStep[p.id];
                        const numVal = parseFloat(cs.value);
                        if (isNaN(numVal) || numVal < 0) { toast({ title: "Invalid commission value", variant: "destructive" }); return; }
                        const commissionValue = Math.round(numVal * 100);
                        approveMutation.mutate({ id: p.id, commissionType: cs.type, commissionValue, commissionNote: cs.note || undefined });
                      }}
                      disabled={approveMutation.isPending || !commissionStep[p.id].value}
                      className="w-full py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                      style={{ background: "#15803d" }}
                      data-testid={`button-confirm-approve-${p.id}`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {approveMutation.isPending ? "Approving..." : "Confirm Approve"}
                    </button>
                  </div>
                ) : (
                  <>
                    <textarea
                      value={rejectNote[p.id] || ""}
                      onChange={e => setRejectNote(prev => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder="Optional note (shown if rejected)..."
                      rows={2}
                      className="w-full px-3 py-2 rounded-xl text-xs focus:outline-none focus:ring-2 resize-none text-foreground"
                      style={{ background: "#0A0A0A", border: "1px solid #2A2A2A", color: "#fff" } as React.CSSProperties}
                      data-testid={`input-reject-note-${p.id}`}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          const suggestion = suggestCommission(p.city);
                          setCommissionStep(prev => ({ ...prev, [p.id]: { type: suggestion.type, value: String(suggestion.value), note: "" } }));
                        }}
                        className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                        style={{ background: "#15803d" }}
                        data-testid={`button-approve-proposal-${p.id}`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        onClick={() => rejectMutation.mutate({ id: p.id, reviewNote: rejectNote[p.id] || undefined })}
                        disabled={rejectMutation.isPending}
                        className="flex-1 py-2.5 rounded-xl text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                        style={{ background: "#dc2626" }}
                        data-testid={`button-reject-proposal-${p.id}`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {p.status === "rejected" && p.reviewNote && (
              <div className="text-xs rounded-lg p-2" style={{ background: "rgba(239,68,68,0.06)" }}>
                <span className="block font-bold mb-0.5" style={{ color: "#dc2626" }}>Rejection Note</span>
                <span style={{ color: "#dc2626" }}>{p.reviewNote}</span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6" data-testid="section-proposals-tab">
      {proposals.length === 0 && (
        <div className="text-center py-16">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "#1A1A1A" }}>
            <Send className="w-7 h-7" style={{ color: "#fb923c" }} />
          </div>
          <h3 className="font-display text-lg font-bold mb-1 text-foreground">No Proposals Yet</h3>
          <p className="text-sm" style={{ color: "#555" }}>Club proposals from users will appear here.</p>
        </div>
      )}

      {pending.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "#fb923c" }}>Pending Review</span>
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full text-white" style={{ background: "#e53e3e" }}>{pending.length}</span>
          </div>
          <div className="space-y-3">{pending.map(renderProposal)}</div>
        </div>
      )}

      {reviewed.length > 0 && (
        <div>
          <span className="text-[11px] font-black uppercase tracking-wider mb-3 block" style={{ color: "#555" }}>Reviewed</span>
          <div className="space-y-3">{reviewed.map(renderProposal)}</div>
        </div>
      )}
    </div>
  );
}

interface AdminTransaction {
  id: string;
  eventId: string;
  rsvpId: string;
  clubId: string;
  userId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpayTransferId?: string | null;
  totalAmount: number;
  baseAmount: number;
  platformFee: number;
  currency: string;
  status: string;
  createdAt: string;
  eventTitle?: string;
  clubName?: string;
  userName?: string | null;
  ticketTypeName?: string | null;
}

interface AdminPaymentsResponse {
  platformRevenue: number;
  totalVolume: number;
  pendingCount: number;
  failedCount: number;
  topClubs: { clubId: string; clubName: string; city: string; totalVolume: number; organizerReceived: number; platformEarned: number }[];
  commissionRates: { clubId: string; clubName: string; city: string; commissionType: string | null; commissionValue: number | null; totalTickets: number; totalEarned: number }[];
  monthlyPlatformRevenue: Array<{ month: string; revenue: number }>;
  revenueByCity: Array<{ city: string; totalVolume: number; platformEarned: number }>;
  transactions: AdminTransaction[];
  total: number;
  page: number;
  limit: number;
}

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function TxStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    transferred: "bg-green-50 text-green-700 border-green-200",
    pending: "bg-amber-50 text-amber-700 border-amber-200",
    failed: "bg-red-50 text-red-700 border-red-200",
  };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${styles[status] ?? "bg-gray-50 text-gray-600 border-gray-200"}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function PaymentsTab() {
  const { toast } = useToast();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeView, setActiveView] = useState<"transactions" | "clubs" | "commissions" | "webhooks">("transactions");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const limit = 20;
  const [retryProgress, setRetryProgress] = useState<{ current: number; total: number } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const buildParams = (overrides: Record<string, string> = {}) => {
    const p = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (statusFilter !== "all") p.set("status", statusFilter);
    if (debouncedSearch) p.set("search", debouncedSearch);
    if (fromDate) p.set("fromDate", fromDate);
    if (toDate) p.set("toDate", toDate);
    Object.entries(overrides).forEach(([k, v]) => p.set(k, v));
    return p;
  };

  const { data, isLoading, refetch } = useQuery<AdminPaymentsResponse>({
    queryKey: ["/api/admin/payments", page, statusFilter, debouncedSearch, fromDate, toDate],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/admin/payments?${buildParams()}`);
      if (!res.ok) throw new Error("Failed to fetch payments");
      return res.json();
    },
  });

  const retryMutation = useMutation({
    mutationFn: async (txId: string) => {
      const res = await apiRequest("POST", `/api/admin/payments/retry/${txId}`, {});
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Retry failed" }));
        throw new Error(err.message || "Retry failed");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Transfer retried!", description: "The payout has been re-attempted." });
      refetch();
    },
    onError: (err: Error) => {
      toast({ title: "Retry failed", description: err.message, variant: "destructive" });
    },
  });

  const retryAllMutation = useMutation({
    mutationFn: async () => {
      const allData = await apiRequest("GET", `/api/admin/payments?page=1&limit=500&status=failed`).then(r => r.json());
      const failedIds: string[] = (allData.transactions as AdminTransaction[]).filter(t => t.status === "failed").map(t => t.id);
      setRetryProgress({ current: 0, total: failedIds.length });
      let succeeded = 0;
      let stillFailed = 0;
      for (let i = 0; i < failedIds.length; i++) {
        setRetryProgress({ current: i + 1, total: failedIds.length });
        const res = await apiRequest("POST", `/api/admin/payments/retry/${failedIds[i]}`, {}).catch(() => null);
        if (res?.ok) succeeded++;
        else stillFailed++;
      }
      setRetryProgress(null);
      return { total: failedIds.length, succeeded, stillFailed };
    },
    onSuccess: ({ total, succeeded, stillFailed }) => {
      if (total === 0) {
        toast({ title: "No failed transfers to retry" });
      } else if (stillFailed === 0) {
        toast({ title: `All ${succeeded} transfers completed!`, description: "Payouts are on their way." });
      } else {
        toast({
          title: `${succeeded} of ${total} succeeded`,
          description: `${stillFailed} still failed — check payout setup for those clubs.`,
          variant: stillFailed === total ? "destructive" : "default",
        });
      }
      refetch();
    },
    onError: () => {
      setRetryProgress(null);
      toast({ title: "Retry all failed", variant: "destructive" });
    },
  });

  const totalPages = data ? Math.ceil(data.total / limit) : 1;
  const maxClubVolume = data?.topClubs?.[0]?.totalVolume ?? 1;

  return (
    <div className="space-y-5" data-testid="section-admin-payments">

      {/* ── Revenue Hero ──────────────────────────────────────────────────── */}
      <div
        className="rounded-[22px] p-5 relative overflow-hidden"
        style={{ background: "#0A0A0A" }}
        data-testid="section-revenue-hero"
      >
        <div className="absolute inset-0 opacity-[0.15]" style={{ background: "radial-gradient(ellipse at top right, #fb923c, transparent 60%)" }} />
        <div className="absolute bottom-0 left-0 w-40 h-40 rounded-full blur-3xl opacity-10" style={{ background: "var(--terra-light)", transform: "translate(-30%, 30%)" }} />

        <div className="relative flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3 h-3" style={{ color: "var(--terra-light)" }} />
              <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.45)" }}>
                Platform Revenue
              </span>
            </div>
            {isLoading ? (
              <div className="h-10 w-36 rounded-xl animate-pulse" style={{ background: "rgba(255,255,255,0.1)" }} />
            ) : (
              <div className="font-display text-4xl font-black text-white leading-none">
                {fmt(data?.platformRevenue ?? 0)}
              </div>
            )}
            <div className="text-[11px] mt-1" style={{ color: "rgba(255,255,255,0.45)" }}>TribeUp's cut</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                try {
                  const exportParams = new URLSearchParams();
                  if (statusFilter !== "all") exportParams.set("status", statusFilter);
                  if (debouncedSearch) exportParams.set("search", debouncedSearch);
                  if (fromDate) exportParams.set("fromDate", fromDate);
                  if (toDate) exportParams.set("toDate", toDate);
                  const res = await apiRequest("GET", `/api/admin/payments/export?${exportParams}`);
                  if (!res.ok) { toast({ title: "Export failed", variant: "destructive" }); return; }
                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `tribeup-payments-${new Date().toISOString().slice(0, 10)}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                } catch { toast({ title: "Export failed", variant: "destructive" }); }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all hover:opacity-80"
              style={{ background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.8)", border: "1px solid rgba(255,255,255,0.15)" }}
              data-testid="button-export-csv"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            <button
              onClick={() => refetch()}
              className="p-1.5 rounded-xl hover:opacity-80 transition-opacity"
              style={{ background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.15)" }}
              data-testid="button-refresh-payments"
            >
              <RefreshCw className="w-4 h-4" style={{ color: "rgba(255,255,255,0.7)" }} />
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2 relative">
          <div className="rounded-xl p-3" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)" }} data-testid="stat-total-volume">
            <div className="text-[9px] font-bold uppercase tracking-wider mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>Total GMV</div>
            {isLoading ? <div className="h-5 w-20 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.1)" }} /> : (
              <div className="text-sm font-black text-white leading-none">{fmt(data?.totalVolume ?? 0)}</div>
            )}
            <div className="text-[9px] mt-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>{data?.total ?? 0} transactions</div>
          </div>
          <div className="rounded-xl p-3" style={{ background: data?.pendingCount ? "rgba(245,158,11,0.15)" : "rgba(255,255,255,0.07)", border: `1px solid ${data?.pendingCount ? "rgba(245,158,11,0.35)" : "rgba(255,255,255,0.1)"}` }} data-testid="stat-pending">
            <div className="flex items-center gap-1 mb-1">
              <Clock className="w-2.5 h-2.5 text-amber-400" />
              <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.4)" }}>Pending</div>
            </div>
            {isLoading ? <div className="h-5 w-12 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.1)" }} /> : (
              <div className="text-sm font-black text-amber-300 leading-none">{data?.pendingCount ?? 0}</div>
            )}
            <div className="text-[9px] mt-0.5" style={{ color: "rgba(255,255,255,0.35)" }}>payouts</div>
          </div>
          <div className="rounded-xl p-3" style={{ background: (data?.failedCount ?? 0) > 0 ? "rgba(220,38,38,0.15)" : "rgba(255,255,255,0.07)", border: `1px solid ${(data?.failedCount ?? 0) > 0 ? "rgba(220,38,38,0.3)" : "rgba(255,255,255,0.1)"}` }} data-testid="stat-failed">
            <div className="flex items-center gap-1 mb-1">
              <XCircle className="w-2.5 h-2.5 text-red-400" />
              <div className="text-[9px] font-bold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.4)" }}>Failed</div>
            </div>
            {isLoading ? <div className="h-5 w-12 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.1)" }} /> : (
              <div className="text-sm font-black text-red-300 leading-none">{data?.failedCount ?? 0}</div>
            )}
            {(data?.failedCount ?? 0) > 0 && (
              <button
                onClick={() => retryAllMutation.mutate()}
                disabled={retryAllMutation.isPending}
                className="mt-1 text-[9px] font-bold px-1.5 py-0.5 rounded-md disabled:opacity-50"
                style={{ background: "rgba(220,38,38,0.3)", color: "#fca5a5" }}
                data-testid="button-retry-all"
              >
                {retryAllMutation.isPending
                  ? (retryProgress ? `${retryProgress.current}/${retryProgress.total}…` : "Loading…")
                  : "Retry All"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Revenue Charts ────────────────────────────────────────────────── */}
      <div className="space-y-3" data-testid="section-revenue-charts">
        {/* Monthly platform revenue */}
        <div
          className="rounded-[22px] p-4"
          style={{ background: "#161616" }}
          data-testid="chart-monthly-revenue"
        >
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4" style={{ color: "#34d399" }} />
            <h3 className="text-sm font-bold text-white">Monthly Platform Revenue</h3>
            <span className="text-[10px] ml-auto" style={{ color: "#555" }}>last 6 months</span>
          </div>
          {isLoading ? (
            <div className="h-36 rounded-xl animate-pulse" style={{ background: "#1A1A1A" }} />
          ) : (
            <ResponsiveContainer width="100%" height={140}>
              <BarChart data={(data?.monthlyPlatformRevenue ?? []).map(r => ({ ...r, label: r.month.slice(5), displayRevenue: r.revenue / 100 }))} barSize={26}>
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: "#555" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#555" }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}K` : v}`} width={42} />
                <Tooltip
                  formatter={(val: number) => [`₹${val.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, "Revenue"]}
                  contentStyle={{ background: "#0A0A0A", border: "1px solid #2A2A2A", borderRadius: 10, fontSize: 11, color: "#fff" }}
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                />
                <Bar dataKey="displayRevenue" radius={[5, 5, 0, 0]}>
                  {(data?.monthlyPlatformRevenue ?? []).map((_, i) => (
                    <Cell key={i} fill={i === (data?.monthlyPlatformRevenue?.length ?? 0) - 1 ? "#34d399" : "rgba(52,211,153,0.2)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Revenue by city */}
        {(data?.revenueByCity?.length ?? 0) > 0 && (
          <div
            className="rounded-[22px] p-4"
            style={{ background: "#161616" }}
            data-testid="chart-city-revenue"
          >
            <div className="flex items-center gap-2 mb-3">
              <BarChart2 className="w-4 h-4" style={{ color: "#60a5fa" }} />
              <h3 className="text-sm font-bold text-white">Revenue by City</h3>
            </div>
            <ResponsiveContainer width="100%" height={Math.max(120, (data?.revenueByCity?.length ?? 1) * 40)}>
              <BarChart data={data!.revenueByCity.map(r => ({ ...r, displayVolume: r.totalVolume / 100, displayFee: r.platformEarned / 100 }))} layout="vertical" barSize={12} barCategoryGap="30%">
                <XAxis type="number" tick={{ fontSize: 10, fill: "#555" }} axisLine={false} tickLine={false} tickFormatter={v => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}K` : v}`} />
                <YAxis type="category" dataKey="city" tick={{ fontSize: 10, fill: "#555" }} axisLine={false} tickLine={false} width={68} />
                <Tooltip
                  formatter={(val: number, name: string) => [`₹${val.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, name === "displayVolume" ? "Total GMV" : "Platform Fee"]}
                  contentStyle={{ background: "#0A0A0A", border: "1px solid #2A2A2A", borderRadius: 10, fontSize: 11, color: "#fff" }}
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                />
                <Bar dataKey="displayVolume" name="displayVolume" fill="rgba(96,165,250,0.15)" radius={[0, 4, 4, 0]} />
                <Bar dataKey="displayFee" name="displayFee" fill="#60a5fa" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex items-center gap-4 mt-2 justify-center">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm" style={{ background: "rgba(96,165,250,0.15)" }} />
                <span className="text-[10px]" style={{ color: "#555" }}>Total GMV</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm" style={{ background: "#60a5fa" }} />
                <span className="text-[10px]" style={{ color: "#555" }}>Platform Fee</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Sub-nav ───────────────────────────────────────────────────────── */}
      <SegmentedControl
        options={[
          { key: "transactions" as const, label: "Txns" },
          { key: "clubs" as const, label: "Top Clubs" },
          { key: "commissions" as const, label: "Commissions" },
          { key: "webhooks" as const, label: "Webhooks" },
        ]}
        value={activeView}
        onChange={setActiveView}
        testIdPrefix="tab-admin-payments"
      />

      {/* ── Transactions view ─────────────────────────────────────────────── */}
      {activeView === "transactions" && (
        <>
          {/* Search input */}
          <div className="relative" data-testid="section-search">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: "#555" }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by event, club, user or payment ID…"
              className="w-full pl-9 pr-3 py-2.5 rounded-2xl text-sm text-white focus:outline-none transition-all"
              style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
              data-testid="input-tx-search"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full flex items-center justify-center"
                style={{ background: "#2A2A2A" }}
                data-testid="button-clear-search"
              >
                <X className="w-3 h-3" style={{ color: "#888" }} />
              </button>
            )}
          </div>

          {/* Status filter chips + Date range */}
          <div className="space-y-2" data-testid="section-filters">
            <div className="flex items-center gap-1.5 flex-wrap">
              {["all", "transferred", "pending", "failed"].map(s => (
                <button
                  key={s}
                  onClick={() => { setStatusFilter(s); setPage(1); }}
                  className="px-3 py-1.5 rounded-full text-[11px] font-bold transition-all"
                  style={statusFilter === s
                    ? { background: "#fff", color: "#000" }
                    : { background: "#1A1A1A", color: "#555" }}
                  data-testid={`filter-${s}`}
                >
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: "#555" }} />
              <input
                type="date"
                value={fromDate}
                onChange={e => { setFromDate(e.target.value); setPage(1); }}
                className="flex-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium text-white focus:outline-none transition-all"
                style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                data-testid="input-date-from"
              />
              <span className="text-[10px] font-bold" style={{ color: "#444" }}>to</span>
              <input
                type="date"
                value={toDate}
                onChange={e => { setToDate(e.target.value); setPage(1); }}
                className="flex-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium text-white focus:outline-none transition-all"
                style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
                data-testid="input-date-to"
              />
              {(fromDate || toDate) && (
                <button
                  onClick={() => { setFromDate(""); setToDate(""); setPage(1); }}
                  className="px-2 py-1.5 rounded-xl text-[10px] font-bold transition-all"
                  style={{ background: "#2A2A2A", color: "#888" }}
                  data-testid="button-clear-dates"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[1,2,3].map(i => <div key={i} className="h-[100px] rounded-[20px] animate-pulse" style={{ background: "#161616" }} />)}
            </div>
          ) : data && data.transactions.length === 0 ? (
            <div className="rounded-[22px] p-10 text-center" style={{ background: "#161616" }} data-testid="empty-payments">
              <IndianRupee className="w-8 h-8 mx-auto mb-2 opacity-20 text-white" />
              <p className="text-sm" style={{ color: "#555" }}>No transactions found.</p>
            </div>
          ) : (
            <div className="space-y-2" data-testid="section-transactions">
              {data?.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="rounded-[20px] p-4"
                  style={{ background: "#161616" }}
                  data-testid={`admin-tx-${tx.id}`}
                >
                  {/* Row 1: event title + total */}
                  <div className="flex items-start justify-between gap-3 mb-1">
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-bold text-white leading-tight truncate">{tx.eventTitle || "Event"}</p>
                      <p className="text-[11px] mt-0.5 truncate" style={{ color: "#555" }}>
                        {tx.clubName || "—"}
                        <span className="mx-1">·</span>
                        {new Date(tx.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                        <span className="font-mono ml-1.5 opacity-50 text-[10px]">#{tx.razorpayPaymentId.slice(-6)}</span>
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[15px] font-black text-white leading-none">{fmt(tx.totalAmount)}</p>
                      <p className="text-[10px] mt-0.5" style={{ color: "#34d399" }}>fee {fmt(tx.platformFee)}</p>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="my-2.5" style={{ height: "1px", background: "#222" }} />

                  {/* Row 2: user + ticket + status + actions */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-[12px] font-semibold text-white truncate">{tx.userName || "Unknown"}</p>
                      <p className="text-[10px] mt-0.5 truncate" style={{ color: "#555", fontStyle: tx.ticketTypeName ? undefined : "italic" }} data-testid={`tx-ticket-${tx.id}`}>
                        {tx.ticketTypeName || "General"} · organiser {fmt(tx.baseAmount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <TxStatusBadge status={tx.status} />
                      {tx.status === "failed" && (
                        <button
                          onClick={() => retryMutation.mutate(tx.id)}
                          disabled={retryMutation.isPending}
                          className="px-2.5 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-1 active:opacity-60 disabled:opacity-40"
                          style={{ background: "rgba(248,113,113,0.1)", color: "#f87171" }}
                          data-testid={`button-retry-${tx.id}`}
                        >
                          <RefreshCw className="w-3 h-3" />
                          Retry
                        </button>
                      )}
                      <button
                        onClick={() => window.open(`/api/payments/receipt/${tx.id}`, "_blank")}
                        className="w-8 h-8 rounded-xl flex items-center justify-center active:opacity-60"
                        style={{ background: "#242424" }}
                        data-testid={`button-receipt-${tx.id}`}
                        title="View receipt"
                      >
                        <FileText className="w-3.5 h-3.5" style={{ color: "#888" }} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {data && totalPages > 1 && (
            <div className="flex items-center justify-between pt-1" data-testid="section-pagination">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-30"
                style={{ background: "#1A1A1A" }}
                data-testid="button-prev-page"
              >
                ← Previous
              </button>
              <span className="text-xs" style={{ color: "#555" }}>Page {page} of {totalPages}</span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-30"
                style={{ background: "#1A1A1A" }}
                data-testid="button-next-page"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {/* ── Top Clubs view ────────────────────────────────────────────────── */}
      {activeView === "clubs" && (
        <div className="rounded-[22px] overflow-hidden" style={{ background: "#161616" }} data-testid="section-top-clubs">
          <div className="px-4 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid #2A2A2A" }}>
            <Award className="w-4 h-4" style={{ color: "#60a5fa" }} />
            <h3 className="text-sm font-bold text-white">Top Clubs by Revenue</h3>
          </div>
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1,2,3,4,5].map(i => <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: "#1A1A1A" }} />)}
            </div>
          ) : !data?.topClubs?.length ? (
            <div className="p-10 text-center">
              <IndianRupee className="w-8 h-8 mx-auto mb-2 opacity-20 text-white" />
              <p className="text-sm" style={{ color: "#555" }}>No revenue data yet.</p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: "#2A2A2A" }}>
              {data.topClubs.map((tc, i) => {
                const pct = Math.max(4, Math.round((tc.totalVolume / maxClubVolume) * 100));
                const medals = ["🥇", "🥈", "🥉"];
                return (
                  <div key={tc.clubId} className="px-4 py-3.5" data-testid={`club-revenue-${tc.clubId}`}>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-base w-6 shrink-0 text-center">{medals[i] ?? <span className="text-[11px] font-bold" style={{ color: "#555" }}>#{i+1}</span>}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold truncate text-white">{tc.clubName}</span>
                          <span className="text-sm font-black shrink-0 text-white">
                            {fmt(tc.totalVolume)}
                          </span>
                        </div>
                        <div className="text-[10px] mt-0.5" style={{ color: "#555" }}>{tc.city}</div>
                      </div>
                    </div>
                    {/* Visual bar */}
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "#2A2A2A" }}>
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, background: i === 0 ? "#60a5fa" : i === 1 ? "#a78bfa" : "#34d399" }}
                        />
                      </div>
                      <div className="text-[10px] font-semibold shrink-0 min-w-[6rem] text-right" style={{ color: "#555" }}>
                        TribeUp: <span style={{ color: "#34d399" }}>{fmt(tc.platformEarned)}</span>
                      </div>
                    </div>
                    <div className="mt-1 text-[10px]" style={{ color: "#444" }}>
                      Organiser received: {fmt(tc.organizerReceived)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Commissions view ─────────────────────────────────────────────── */}
      {activeView === "commissions" && (
        isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map(i => <div key={i} className="h-14 rounded-2xl animate-pulse" style={{ background: "#161616" }} />)}
          </div>
        ) : data?.commissionRates && data.commissionRates.length > 0 ? (
          <>
            <BulkCommissionCard
              cities={Array.from(new Set(data.commissionRates.map(r => r.city).filter(Boolean))).sort()}
              onUpdated={() => refetch()}
            />
            <CommissionRatesSection commissionRates={data.commissionRates} onUpdated={() => refetch()} />
          </>
        ) : (
          <div className="rounded-[22px] p-10 text-center" style={{ background: "#161616" }} data-testid="empty-commissions">
            <Tag className="w-8 h-8 mx-auto mb-3 opacity-20 text-white" />
            <p className="text-sm font-semibold text-white mb-1">No clubs with paid tickets yet</p>
            <p className="text-[12px]" style={{ color: "#555" }}>Commission rates will appear here once a club sells its first ticket.</p>
          </div>
        )
      )}

      {/* ── Webhooks view ─────────────────────────────────────────────────── */}
      {activeView === "webhooks" && <WebhookLogsView />}
    </div>
  );
}

function WebhookLogsView() {
  const [wPage, setWPage] = useState(1);
  const [wStatusFilter, setWStatusFilter] = useState("all");
  const W_LIMIT = 25;

  interface WebhookLog {
    id: string;
    eventType: string;
    razorpayPaymentId: string | null;
    razorpayOrderId: string | null;
    status: string;
    errorMessage: string | null;
    durationMs: number | null;
    createdAt: string;
  }

  const { data: wData, isLoading: wLoading } = useQuery<{ logs: WebhookLog[]; total: number; page: number; limit: number }>({
    queryKey: ["/api/admin/webhook-logs", wPage, wStatusFilter],
    queryFn: async () => {
      const p = new URLSearchParams({ page: String(wPage), limit: String(W_LIMIT) });
      if (wStatusFilter !== "all") p.set("status", wStatusFilter);
      const res = await apiRequest("GET", `/api/admin/webhook-logs?${p}`);
      if (!res.ok) throw new Error("Failed to fetch webhook logs");
      return res.json();
    },
  });

  const wTotal = wData?.total ?? 0;
  const wTotalPages = Math.ceil(wTotal / W_LIMIT);
  const statusCfg: Record<string, { bg: string; text: string; label: string }> = {
    success:   { bg: "rgba(22,163,74,0.1)",   text: "#16a34a", label: "Success"   },
    failed:    { bg: "rgba(220,38,38,0.1)",    text: "#dc2626", label: "Failed"    },
    duplicate: { bg: "rgba(99,102,241,0.1)",   text: "#6366f1", label: "Duplicate" },
    skipped:   { bg: "rgba(156,163,175,0.15)", text: "#9ca3af", label: "Skipped"   },
  };

  return (
    <div className="space-y-3" data-testid="section-webhook-logs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4" style={{ color: "#60a5fa" }} />
          <h3 className="text-sm font-bold text-white">Webhook Event Log</h3>
          {wTotal > 0 && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: "#2A2A2A", color: "#888" }}>{wTotal} total</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {["all", "success", "failed", "duplicate", "skipped"].map(s => (
          <button
            key={s}
            onClick={() => { setWStatusFilter(s); setWPage(1); }}
            className="px-3 py-1 rounded-full text-[10px] font-bold transition-all"
            style={wStatusFilter === s
              ? { background: "#fff", color: "#000" }
              : { background: "#1A1A1A", color: "#555" }}
            data-testid={`filter-webhook-${s}`}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {wLoading ? (
        <div className="space-y-2">
          {[1,2,3].map(i => <div key={i} className="h-14 rounded-2xl animate-pulse" style={{ background: "#161616" }} />)}
        </div>
      ) : !wData?.logs.length ? (
        <div className="rounded-[22px] p-10 text-center" style={{ background: "#161616" }}>
          <Zap className="w-8 h-8 mx-auto mb-2 opacity-20 text-white" />
          <p className="text-sm font-semibold text-white mb-1">No webhook events yet</p>
          <p className="text-[12px]" style={{ color: "#555" }}>Events are logged when Razorpay sends payment webhooks.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {wData.logs.map((log) => {
            const sc = statusCfg[log.status] ?? { bg: "rgba(255,255,255,0.05)", text: "#888", label: log.status };
            return (
              <div
                key={log.id}
                className="rounded-[18px] p-3.5"
                style={{ background: "#161616" }}
                data-testid={`webhook-log-${log.id}`}
              >
                {/* Row 1: event type + status badge */}
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="text-[13px] font-semibold text-white leading-tight truncate flex-1">{log.eventType}</p>
                  <div className="flex items-center gap-2 shrink-0">
                    {log.errorMessage && (
                      <button
                        title={log.errorMessage}
                        className="px-2 py-0.5 rounded-lg text-[10px] font-bold"
                        style={{ background: "rgba(248,113,113,0.1)", color: "#f87171" }}
                      >
                        Error ⓘ
                      </button>
                    )}
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full" style={{ background: sc.bg, color: sc.text }}>
                      {sc.label}
                    </span>
                  </div>
                </div>
                {/* Row 2: payment ID + time + duration */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-[11px] truncate" style={{ color: "#555" }}>
                      {log.razorpayPaymentId ? log.razorpayPaymentId : "—"}
                    </p>
                    <p className="text-[10px] mt-0.5" style={{ color: "#444" }}>
                      {new Date(log.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      <span className="mx-1">·</span>
                      {new Date(log.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </p>
                  </div>
                  {log.durationMs != null && (
                    <span className="text-[11px] font-mono shrink-0 px-2 py-0.5 rounded-lg" style={{ background: "#1A1A1A", color: "#555" }}>
                      {log.durationMs}ms
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {wTotalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <button
            onClick={() => setWPage(p => Math.max(1, p - 1))}
            disabled={wPage <= 1}
            className="px-3 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-30"
            style={{ background: "#1A1A1A" }}
            data-testid="button-webhook-prev"
          >
            ← Previous
          </button>
          <span className="text-xs" style={{ color: "#555" }}>Page {wPage} of {wTotalPages}</span>
          <button
            onClick={() => setWPage(p => Math.min(wTotalPages, p + 1))}
            disabled={wPage >= wTotalPages}
            className="px-3 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-30"
            style={{ background: "#1A1A1A" }}
            data-testid="button-webhook-next"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

function BulkCommissionCard({ cities, onUpdated }: { cities: string[]; onUpdated: () => void }) {
  const { toast } = useToast();
  const [city, setCity] = useState(cities[0] ?? "");
  const [commType, setCommType] = useState<"percentage" | "fixed">("percentage");
  const [commValue, setCommValue] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const bulkMutation = useMutation({
    mutationFn: async () => {
      const val = parseInt(commValue);
      if (isNaN(val) || val < 0) throw new Error("Enter a valid value");
      const res = await apiRequest("POST", "/api/admin/bulk-commission", { city, commissionType: commType, commissionValue: val });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ message: "Failed" }));
        throw new Error(err.message);
      }
      return res.json();
    },
    onSuccess: (data) => {
      toast({ title: `Updated ${data.updatedCount} club${data.updatedCount !== 1 ? "s" : ""} in ${data.city}` });
      setCommValue("");
      setConfirmed(false);
      onUpdated();
    },
    onError: (err: Error) => {
      setConfirmed(false);
      toast({ title: "Update failed", description: err.message, variant: "destructive" });
    },
  });

  if (cities.length === 0) return null;

  const label = commType === "fixed" ? `₹${commValue || "0"} flat per ticket` : `${commValue || "0"}% of ticket price`;

  return (
    <div className="rounded-[20px] p-4 mb-3" style={{ background: "#161616" }} data-testid="section-bulk-commission">
      <div className="flex items-center gap-2 mb-3">
        <Zap className="w-4 h-4" style={{ color: "#facc15" }} />
        <h3 className="text-sm font-bold text-white">Apply Rate to Entire City</h3>
      </div>
      <div className="flex gap-2 mb-3 flex-wrap">
        <select
          value={city}
          onChange={e => { setCity(e.target.value); setConfirmed(false); }}
          className="flex-1 min-w-[110px] px-3 py-2 rounded-xl text-xs font-semibold text-white focus:outline-none transition-all"
          style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
          data-testid="select-bulk-city"
        >
          {cities.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="flex rounded-xl overflow-hidden" style={{ background: "#0A0A0A" }}>
          <button
            onClick={() => { setCommType("percentage"); setConfirmed(false); }}
            className="px-3 py-2 text-xs font-bold rounded-xl transition-all"
            style={commType === "percentage" ? { background: "#fff", color: "#000" } : { color: "#555" }}
            data-testid="button-bulk-type-percentage"
          >%</button>
          <button
            onClick={() => { setCommType("fixed"); setConfirmed(false); }}
            className="px-3 py-2 text-xs font-bold rounded-xl transition-all"
            style={commType === "fixed" ? { background: "#fff", color: "#000" } : { color: "#555" }}
            data-testid="button-bulk-type-fixed"
          >₹</button>
        </div>
        <input
          type="number"
          min="0"
          max={commType === "percentage" ? "100" : undefined}
          value={commValue}
          onChange={e => { setCommValue(e.target.value); setConfirmed(false); }}
          placeholder={commType === "percentage" ? "e.g. 10" : "e.g. 5000"}
          className="w-24 px-3 py-2 rounded-xl text-xs font-mono text-white focus:outline-none transition-all"
          style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
          data-testid="input-bulk-value"
        />
      </div>
      {commValue && !confirmed && (
        <button
          onClick={() => setConfirmed(true)}
          className="w-full py-2 rounded-xl text-xs font-bold transition-all text-white"
          style={{ background: "#1A1A1A", border: "1px solid #2A2A2A" }}
          data-testid="button-bulk-confirm-preview"
        >
          Apply {label} to all clubs in {city}
        </button>
      )}
      {confirmed && (
        <div className="rounded-xl p-3 flex items-center justify-between gap-3" style={{ background: "rgba(248,113,113,0.06)" }}>
          <p className="text-xs font-semibold" style={{ color: "#f87171" }}>
            This will overwrite commission for every club in {city}. Continue?
          </p>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => setConfirmed(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-bold text-white"
              style={{ background: "#2A2A2A" }}
              data-testid="button-bulk-cancel"
            >No</button>
            <button
              onClick={() => bulkMutation.mutate()}
              disabled={bulkMutation.isPending}
              className="px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
              style={{ background: "#dc2626", color: "#fff" }}
              data-testid="button-bulk-apply"
            >
              {bulkMutation.isPending ? "Applying…" : "Yes, apply"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CommissionRatesSection({ commissionRates, onUpdated }: {
  commissionRates: { clubId: string; clubName: string; city: string; commissionType: string | null; commissionValue: number | null; totalTickets: number; totalEarned: number }[];
  onUpdated: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <div className="rounded-[20px] p-4" style={{ background: "#161616" }} data-testid="section-commission-rates">
      <h3 className="text-sm font-bold mb-3 text-white">Commission Rates by Club</h3>
      <div className="space-y-0">
        {commissionRates.map((cr, i) => (
          <div key={cr.clubId} style={{ borderBottom: i < commissionRates.length - 1 ? "1px solid #222" : undefined }}>
            <div className="flex items-center justify-between py-2.5">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate text-white">{cr.clubName}</div>
                  <div className="text-[10px]" style={{ color: "#555" }}>
                    {cr.city} · {cr.totalTickets} tickets
                    {cr.totalEarned > 0 && <span className="font-semibold" style={{ color: "#34d399" }}> · TribeUp: ₹{(cr.totalEarned / 100).toLocaleString("en-IN")}</span>}
                  </div>
                </div>
                <span
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0"
                  style={{
                    background: cr.commissionType ? "rgba(96,165,250,0.1)" : "rgba(255,255,255,0.04)",
                    color: cr.commissionType ? "#60a5fa" : "#555",
                    opacity: cr.commissionType ? 1 : 0.8,
                  }}
                >
                  {cr.commissionType === "fixed"
                    ? `₹${((cr.commissionValue ?? 0) / 100).toFixed(0)} fixed`
                    : cr.commissionType === "percentage"
                      ? `${((cr.commissionValue ?? 700) / 100).toFixed(0)}%`
                      : "7% default"}
                </span>
              </div>
              <button
                onClick={() => setOpenId(openId === cr.clubId ? null : cr.clubId)}
                className="ml-2 shrink-0 text-[10px] font-semibold px-2 py-1 rounded-lg hover:opacity-70 transition-opacity text-white"
                style={{ background: "#2A2A2A" }}
                data-testid={`button-edit-commission-${cr.clubId}`}
              >
                {openId === cr.clubId ? "Close" : "Edit"}
              </button>
            </div>
            {openId === cr.clubId && (
              <CommissionEditPopover
                clubId={cr.clubId}
                currentType={cr.commissionType}
                currentValue={cr.commissionValue}
                onSaved={() => { setOpenId(null); onUpdated(); }}
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}


interface AdminCity {
  id: number;
  name: string;
  isActive: boolean;
  displayOrder: number;
}

function parseCityError(err: Error, fallback: string): string {
  try {
    const jsonPart = err.message.replace(/^\d+:\s*/, "");
    const parsed = JSON.parse(jsonPart) as { message?: string };
    return parsed.message || fallback;
  } catch {
    return fallback;
  }
}

function CitiesTab() {
  const { toast } = useToast();
  const [newCityName, setNewCityName] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState<Record<number, string>>({});

  const { data: cities = [], isLoading } = useQuery<AdminCity[]>({
    queryKey: ["/api/admin/cities"],
  });

  const { data: analyticsData } = useQuery<AdminAnalytics>({
    queryKey: ["/api/admin/analytics"],
  });

  const clubCountMap: Record<string, number> = {};
  for (const s of analyticsData?.cityCounts ?? []) {
    clubCountMap[s.city] = s.count;
  }

  const invalidateCityQueries = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/admin/cities"] });
    queryClient.invalidateQueries({ queryKey: ["/api/cities"] });
  };

  const addMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/cities", { name: newCityName.trim() }),
    onSuccess: () => {
      setNewCityName("");
      invalidateCityQueries();
      toast({ title: "City added" });
    },
    onError: (err: Error) => {
      toast({ title: parseCityError(err, "Failed to add city"), variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      apiRequest("PATCH", `/api/admin/cities/${id}`, { isActive }),
    onSuccess: () => {
      invalidateCityQueries();
    },
    onError: () => {
      toast({ title: "Failed to update city", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/cities/${id}`),
    onSuccess: (_res: Response, id: number) => {
      setDeleteConfirmId(null);
      setDeleteError((prev) => { const n = { ...prev }; delete n[id]; return n; });
      invalidateCityQueries();
      toast({ title: "City deleted" });
    },
    onError: (err: Error, id: number) => {
      setDeleteError((prev) => ({ ...prev, [id]: parseCityError(err, "Cannot delete city") }));
      setDeleteConfirmId(null);
    },
  });

  const inputStyle: React.CSSProperties = {
    background: "#1A1A1A",
    color: "#fff",
    outline: "none",
    border: "1px solid #2A2A2A",
  };

  return (
    <div className="space-y-4" data-testid="section-cities">
      <div className="flex items-center gap-3 px-1 py-2">
        <div className="w-11 h-11 rounded-[14px] flex items-center justify-center" style={{ background: "#1A1A1A" }}>
          <MapPin className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-[15px] font-black text-white">City Management</p>
          <p className="text-[11px]" style={{ color: "#555" }}>Add, toggle or remove platform cities</p>
        </div>
      </div>

      <div className="rounded-[20px] p-5 space-y-3" style={{ background: "#161616" }}>
        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#555" }}>Add New City</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={newCityName}
            onChange={(e) => setNewCityName(e.target.value)}
            placeholder="e.g. Hyderabad"
            className="flex-1 px-4 py-3 rounded-[14px] text-sm transition-all"
            style={inputStyle}
            onKeyDown={(e) => { if (e.key === "Enter" && newCityName.trim()) addMutation.mutate(); }}
            data-testid="input-city-name"
          />
          <button
            onClick={() => addMutation.mutate()}
            disabled={!newCityName.trim() || addMutation.isPending}
            className="px-5 py-3 rounded-[14px] text-sm font-bold text-black transition-all disabled:opacity-40"
            style={{ background: "#fff" }}
            data-testid="button-add-city"
          >
            {addMutation.isPending ? "Adding…" : "Add City"}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-wider px-1" style={{ color: "#555" }}>
          All Cities ({cities.length})
        </p>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 rounded-[16px]" />)}
          </div>
        ) : cities.length === 0 ? (
          <div className="rounded-[16px] p-6 text-center text-sm" style={{ color: "#555", background: "#161616" }}>
            No cities yet. Add one above.
          </div>
        ) : (
          cities.map((city) => {
            const clubCount = clubCountMap[city.name] ?? 0;
            const isConfirmingDelete = deleteConfirmId === city.id;
            const errMsg = deleteError[city.id];
            return (
              <div
                key={city.id}
                className="rounded-[16px] px-4 py-3 flex items-center gap-3"
                style={{ background: "#161616" }}
                data-testid={`card-city-${city.id}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[14px] font-bold text-white truncate">{city.name}</span>
                    {clubCount > 0 && (
                      <span
                        className="text-[10px] font-black px-2 py-0.5 rounded-full"
                        style={{ background: "#2A2A2A", color: "#aaa" }}
                        data-testid={`badge-club-count-${city.id}`}
                      >
                        {clubCount} club{clubCount !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                  {!city.isActive && (
                    <span className="text-[10px] font-semibold" style={{ color: "#dc2626" }}>Inactive</span>
                  )}
                  {errMsg && (
                    <p className="text-[10px] mt-0.5" style={{ color: "#dc2626" }}>{errMsg}</p>
                  )}
                </div>

                <button
                  onClick={() => toggleMutation.mutate({ id: city.id, isActive: !city.isActive })}
                  disabled={toggleMutation.isPending}
                  className="w-10 h-6 rounded-full relative transition-all shrink-0 disabled:opacity-40"
                  style={{ background: city.isActive ? "#fff" : "#2A2A2A" }}
                  aria-label={city.isActive ? "Deactivate city" : "Activate city"}
                  data-testid={`toggle-city-${city.id}`}
                >
                  <span
                    className="absolute top-0.5 w-5 h-5 rounded-full transition-all"
                    style={{
                      background: city.isActive ? "#000" : "#555",
                      left: city.isActive ? "calc(100% - 22px)" : "2px",
                    }}
                  />
                </button>

                {isConfirmingDelete ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => deleteMutation.mutate(city.id)}
                      disabled={deleteMutation.isPending}
                      className="text-[11px] font-bold px-3 py-1.5 rounded-xl transition-all disabled:opacity-40"
                      style={{ background: "#dc2626", color: "#fff" }}
                      data-testid={`button-confirm-delete-${city.id}`}
                    >
                      {deleteMutation.isPending ? "…" : "Delete"}
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(null)}
                      className="text-[11px] font-bold px-3 py-1.5 rounded-xl transition-all"
                      style={{ background: "#2A2A2A", color: "#aaa" }}
                      data-testid={`button-cancel-delete-${city.id}`}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setDeleteError((p) => { const n = { ...p }; delete n[city.id]; return n; });
                      setDeleteConfirmId(city.id);
                    }}
                    className="w-8 h-8 flex items-center justify-center rounded-xl transition-all shrink-0"
                    style={{ background: "#1A1A1A" }}
                    aria-label="Delete city"
                    data-testid={`button-delete-${city.id}`}
                  >
                    <X className="w-3.5 h-3.5" style={{ color: "#555" }} />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="rounded-[14px] p-4 flex items-start gap-3" style={{ background: "#161616" }}>
        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: "#555" }} />
        <p className="text-[11px] leading-relaxed" style={{ color: "#555" }}>
          Inactive cities are hidden from club creation and explore filters but existing clubs are unaffected.
          Cities with clubs cannot be deleted — remove or move the clubs first.
        </p>
      </div>
    </div>
  );
}
