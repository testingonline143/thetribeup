import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";

import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import type { JoinRequest, Club } from "@shared/schema";
import type { User } from "@shared/models/auth";
import {
  Edit2, Check, X, Calendar, MapPin, RefreshCw,
  User as UserIcon, Users, LogIn, Camera, Loader2, LayoutDashboard,
  ChevronRight, LogOut, Clock3, CheckCircle2, XCircle, Ticket,
  ChevronDown, BarChart3, ShieldCheck, Medal, PlusCircle, Link2,
} from "lucide-react";

/* ─── helpers ─────────────────────────────────────────────────── */
function memberSince(createdAt?: string | null) {
  if (!createdAt) return null;
  const months = Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60 * 24 * 30));
  if (months < 1) return "New member";
  if (months < 12) return `${months}m member`;
  return `${Math.floor(months / 12)}y member`;
}

/* ─── page root ────────────────────────────────────────────────── */
export default function Profile() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto space-y-4" style={{ paddingBottom: "calc(6rem + env(safe-area-inset-bottom))" }}>
          <div className="h-36 animate-pulse" style={{ background: "var(--ink3)" }} />
          <div className="px-4 space-y-4">
            <div className="glass-card rounded-2xl p-6 h-24 animate-pulse" />
            <div className="glass-card rounded-2xl p-4 h-16 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4" style={{ paddingBottom: "calc(6rem + env(safe-area-inset-bottom))" }}>
        <div className="glass-card rounded-2xl p-8 text-center max-w-sm w-full space-y-4">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto border-2" style={{ background: "var(--terra-pale)", borderColor: "var(--terra)" }}>
            <UserIcon className="w-8 h-8" style={{ color: "var(--terra)" }} />
          </div>
          <h2 className="font-display text-xl font-bold text-foreground" data-testid="text-sign-in-heading">Your Profile</h2>
          <p className="text-sm text-muted-foreground" data-testid="text-sign-in-message">Sign in to view your profile, joined clubs, and upcoming events.</p>
          <button
            onClick={() => { window.location.href = "/login"; }}
            className="rounded-xl px-8 py-3 text-sm font-semibold inline-flex items-center gap-2 text-white"
            style={{ background: "var(--terra)" }}
            data-testid="button-sign-in-profile"
          >
            <LogIn className="w-4 h-4" />
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return <ProfileContent user={user} />;
}

/* ─── main content (authenticated) ─────────────────────────────── */
function ProfileContent({ user }: { user: User }) {
  const { data: rsvps = [] } = useQuery<UserRsvp[]>({
    queryKey: ["/api/user/events", user.id],
    queryFn: async () => { const r = await apiRequest("GET", "/api/user/events"); return r.json(); },
  });
  const { data: joinRequests = [] } = useQuery<JoinRequest[]>({
    queryKey: ["/api/user/join-requests", user.id],
    queryFn: async () => { const r = await apiRequest("GET", "/api/user/join-requests"); return r.json(); },
  });
  const { data: attendanceStats = [] } = useQuery<{ clubId: string; attended: number }[]>({
    queryKey: ["/api/user/attendance-stats"],
  });
  const { data: foundingData } = useQuery<{ clubs: { clubId: string; clubName: string; isFoundingMember: boolean | null }[] }>({
    queryKey: ["/api/user/founding-status"],
  });
  const { data: proposals = [] } = useQuery<{ id: string; clubName: string; category: string; status: string; reviewNote: string | null; createdAt: string }[]>({
    queryKey: ["/api/club-proposals/mine"],
    enabled: !!user,
  });

  const approvedClubs = (joinRequests as any[]).filter(r => r.status === "approved").length;
  const totalEvents  = rsvps.length;
  const totalCheckin = rsvps.filter(r => r.checkedIn).length;
  const totalAttended = attendanceStats.reduce((s, a) => s + a.attended, 0);
  const isAnyFoundingMember = foundingData?.clubs?.some(c => c.isFoundingMember) ?? false;

  const stats = [
    { label: "Clubs",    value: approvedClubs, icon: "🏕️" },
    { label: "RSVPs",    value: totalEvents,   icon: "📅" },
    { label: "Check-ins",value: totalCheckin,  icon: "✅" },
    { label: "Proposed", value: proposals.length, icon: "💡" },
  ];

  return (
    <div className="min-h-screen bg-background" style={{ paddingBottom: "calc(6rem + env(safe-area-inset-bottom))" }}>
      {/* ── Cover banner ── */}
      <CoverBanner />

      <div className="max-w-2xl mx-auto px-4 space-y-4">
        {/* ── Hero card (avatar + name + handle + badges) ── */}
        <ProfileHero
          user={user}
          totalAttended={totalAttended}
          isAnyFoundingMember={isAnyFoundingMember}
        />

        {/* ── Stats grid ── */}
        <div className="glass-card rounded-2xl px-2 py-3" data-testid="section-stats">
          <div className="grid grid-cols-4 divide-x" style={{ borderColor: "var(--warm-border)" }}>
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-1 py-1" data-testid={`stat-${s.label.toLowerCase()}`}>
                <span className="text-lg leading-none">{s.icon}</span>
                <span className="font-display text-xl font-black text-foreground leading-none">{s.value}</span>
                <span className="text-[10px] text-muted-foreground">{s.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Profile completion card ── */}
        <ProfileCompletion user={user} />

        {/* ── Social media ── */}
        <SocialMedia user={user} />

        {/* ── Quick action links ── */}
        <QuickActions user={user} />

        {/* ── Activity sections ── */}
        <section data-testid="section-activity" className="space-y-0">
          <UserEvents rsvps={rsvps} />
          <JoinedClubs userId={user.id} joinRequests={joinRequests as any[]} />
          <AttendanceSection />
          <MyProposals proposals={proposals} />
          <KudosReceived userId={user.id} />
        </section>
      </div>
    </div>
  );
}

/* ─── cover banner ─────────────────────────────────────────────── */
function CoverBanner() {
  return (
    <div
      className="w-full h-36 flex items-center justify-center text-xs font-medium select-none relative overflow-hidden"
      style={{
        background: "linear-gradient(135deg, #18181B 0%, #27272A 50%, rgba(139,92,246,0.18) 100%)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
      }}
      data-testid="div-cover-banner"
    >
      {/* decorative blobs */}
      <div className="absolute top-4 right-8 w-24 h-24 rounded-full opacity-20" style={{ background: "radial-gradient(circle, var(--terra) 0%, transparent 70%)" }} />
      <div className="absolute bottom-2 left-12 w-16 h-16 rounded-full opacity-10" style={{ background: "radial-gradient(circle, #F59E0B 0%, transparent 70%)" }} />
      <span className="text-muted-foreground z-10 tracking-wide">✦ CultFam Profile</span>
    </div>
  );
}

/* ─── profile hero ─────────────────────────────────────────────── */
function ProfileHero({ user, totalAttended, isAnyFoundingMember }: { user: User; totalAttended: number; isAnyFoundingMember: boolean }) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(user.firstName || "");
  const [editBio, setEditBio] = useState(user.bio || "");
  const [editCity, setEditCity] = useState(user.city || "");
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const photoMutation = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      const up = await fetch("/api/upload", { method: "POST", body: fd, credentials: "include" });
      if (!up.ok) throw new Error("Upload failed");
      const { url } = await up.json();
      const res = await apiRequest("PATCH", "/api/user/profile", { profileImageUrl: url });
      if (!res.ok) throw new Error("Failed to save photo");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({ title: "Profile photo updated!" });
    },
    onError: () => toast({ title: "Failed to upload photo", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { name: string; bio: string; city: string }) => {
      const res = await apiRequest("PATCH", "/api/user/profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setEditing(false);
      setError("");
    },
    onError: () => setError("Failed to update profile"),
  });

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    if (file.size > 5 * 1024 * 1024) { toast({ title: "Image must be under 5MB", variant: "destructive" }); return; }
    photoMutation.mutate(file);
  };

  const handleSave = () => {
    if (!editName || editName.length < 2) { setError("Name must be at least 2 characters"); return; }
    updateMutation.mutate({ name: editName, bio: editBio, city: editCity });
  };

  const displayName = user.firstName || (user.email ? user.email.split("@")[0] : "User");
  const handle = user.email ? "@" + user.email.split("@")[0] : null;
  const since = memberSince((user as any).createdAt);

  return (
    <div className="glass-card rounded-2xl p-5 -mt-6 relative" data-testid="card-profile">
      {/* top row: avatar + name + edit */}
      <div className="flex items-start gap-4">
        {/* avatar */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="relative w-[72px] h-[72px] rounded-full flex items-center justify-center shrink-0 overflow-hidden border-2 group"
          style={{ background: "var(--terra-pale)", borderColor: "var(--terra)" }}
          disabled={photoMutation.isPending}
          data-testid="button-upload-photo"
        >
          {photoMutation.isPending ? (
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--terra)" }} />
          ) : user.profileImageUrl ? (
            <img src={user.profileImageUrl} alt="" className="w-full h-full object-cover rounded-full" />
          ) : (
            <UserIcon className="w-8 h-8" style={{ color: "var(--terra)" }} />
          )}
          {!photoMutation.isPending && (
            <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="w-5 h-5 text-white" />
            </div>
          )}
        </button>
        <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={handlePhotoSelect} data-testid="input-photo-upload" />

        {/* name + handle */}
        <div className="flex-1 min-w-0">
          {editing ? null : (
            <>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-black leading-tight truncate" style={{ color: "var(--terra)" }} data-testid="text-profile-name">{displayName}</h1>
                <button
                  onClick={() => setEditing(true)}
                  className="w-7 h-7 rounded-full glass-card text-muted-foreground flex items-center justify-center shrink-0"
                  data-testid="button-edit-name"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
              {handle && <p className="text-sm text-muted-foreground truncate" data-testid="text-profile-handle">{handle}</p>}
              {user.city && (
                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1" data-testid="text-profile-city">
                  <MapPin className="w-3 h-3 shrink-0" />{user.city}
                </p>
              )}
              {user.bio && (
                <p className="text-sm text-foreground mt-1.5 leading-snug" data-testid="text-profile-bio">{user.bio}</p>
              )}
            </>
          )}
        </div>
      </div>

      {/* edit form */}
      {editing && (
        <div className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Name</label>
            <input type="text" value={editName} onChange={e => setEditName(e.target.value)}
              className="w-full px-3 py-2 rounded-md border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              style={{ borderColor: "var(--warm-border)", background: "var(--cream)" }}
              data-testid="input-edit-name" autoFocus />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">City</label>
            <input type="text" value={editCity} onChange={e => setEditCity(e.target.value)} placeholder="e.g. Hyderabad"
              className="w-full px-3 py-2 rounded-md border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              style={{ borderColor: "var(--warm-border)", background: "var(--cream)" }}
              data-testid="input-edit-city" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Bio</label>
            <textarea value={editBio} onChange={e => setEditBio(e.target.value.slice(0, 200))} placeholder="Tell your club about yourself" rows={3}
              className="w-full px-3 py-2 rounded-md border text-sm text-foreground focus:outline-none focus:ring-2 resize-none"
              style={{ borderColor: "var(--warm-border)", background: "var(--cream)" }}
              data-testid="input-edit-bio" />
            <p className="text-xs text-muted-foreground text-right mt-0.5">{editBio.length}/200</p>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={updateMutation.isPending}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold disabled:opacity-50 text-white"
              style={{ background: "var(--terra)" }} data-testid="button-save-profile">
              <Check className="w-3.5 h-3.5" />{updateMutation.isPending ? "Saving…" : "Save"}
            </button>
            <button onClick={() => { setEditing(false); setEditName(user.firstName || ""); setEditBio(user.bio || ""); setEditCity(user.city || ""); setError(""); }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md glass-card text-muted-foreground text-xs font-semibold"
              data-testid="button-cancel-edit">
              <X className="w-3.5 h-3.5" />Cancel
            </button>
          </div>
        </div>
      )}

      {/* badge chips */}
      {!editing && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {since && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full"
              style={{ background: "var(--ink3)", color: "var(--muted-warm)", border: "1px solid rgba(255,255,255,0.08)" }}
              data-testid="badge-member-since">
              🏕 {since}
            </span>
          )}
          {isAnyFoundingMember && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full"
              style={{ background: "rgba(245,158,11,0.15)", color: "#F59E0B", border: "1px solid rgba(245,158,11,0.3)" }}
              data-testid="badge-founding-member">
              ⚡ Founding Member
            </span>
          )}
          {totalAttended > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full"
              style={{ background: "var(--terra-pale)", color: "var(--terra)", border: "1px solid rgba(139,92,246,0.25)" }}
              data-testid="badge-attended-total">
              <CheckCircle2 className="w-3 h-3" />{totalAttended} attended
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── profile completion card ──────────────────────────────────── */
function ProfileCompletion({ user }: { user: User }) {
  const steps = [
    { label: "Profile photo",   done: !!user.profileImageUrl },
    { label: "Display name",    done: !!(user.firstName && user.firstName.length >= 2) },
    { label: "City",            done: !!user.city },
    { label: "Bio",             done: !!(user.bio && user.bio.length >= 10) },
  ];
  const done = steps.filter(s => s.done).length;
  const pct = Math.round((done / steps.length) * 100);

  if (pct === 100) return null;

  return (
    <div className="rounded-2xl p-5 overflow-hidden relative" style={{
      background: "linear-gradient(135deg, #7C3AED 0%, #9333EA 60%, #C026D3 100%)",
    }} data-testid="card-profile-completion">
      <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20" style={{ background: "radial-gradient(circle, #fff 0%, transparent 70%)", transform: "translate(30%, -30%)" }} />
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
          <UserIcon className="w-5 h-5 text-white" />
        </div>
        <div>
          <h3 className="font-display text-base font-black text-white">Complete Your Profile</h3>
          <p className="text-xs text-white/70 mt-0.5">Unlock all features by completing your profile</p>
        </div>
      </div>

      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-bold text-white">Profile Completion</span>
        <span className="text-xs font-black text-white" data-testid="text-completion-pct">{pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-white/20 mb-4">
        <div className="h-full rounded-full bg-white transition-all" style={{ width: `${pct}%` }} data-testid="bar-completion" />
      </div>

      <div className="space-y-1.5 mb-4">
        {steps.map(s => (
          <div key={s.label} className="flex items-center gap-2 text-xs" data-testid={`step-${s.label.toLowerCase().replace(/ /g, "-")}`}>
            {s.done
              ? <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
              : <div className="w-3.5 h-3.5 rounded-full border border-white/40 shrink-0" />}
            <span className={s.done ? "text-white/90" : "text-white/50 line-through"}>{s.label}</span>
          </div>
        ))}
      </div>

      <button
        onClick={() => { }}
        className="w-full py-2.5 rounded-xl bg-white text-center text-sm font-black transition-all"
        style={{ color: "#7C3AED" }}
        data-testid="button-complete-profile"
      >
        Complete Your Profile →
      </button>
    </div>
  );
}

/* ─── social media ─────────────────────────────────────────────── */
const SOCIAL_CONFIG = [
  { key: "instagram" as const, label: "Instagram", icon: "📸", prefix: "instagram.com/", placeholder: "your_username" },
  { key: "twitter"   as const, label: "X / Twitter", icon: "🐦", prefix: "x.com/",         placeholder: "your_username" },
  { key: "linkedin"  as const, label: "LinkedIn",   icon: "💼", prefix: "linkedin.com/in/", placeholder: "your-name" },
];

function SocialMedia({ user }: { user: User }) {
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const links = (user as any).socialLinks as { instagram?: string; twitter?: string; linkedin?: string } | null ?? {};
  const [draft, setDraft] = useState({ instagram: links.instagram ?? "", twitter: links.twitter ?? "", linkedin: links.linkedin ?? "" });

  const mutation = useMutation({
    mutationFn: async (socialLinks: typeof draft) => {
      const res = await apiRequest("PATCH", "/api/user/profile", { socialLinks });
      if (!res.ok) throw new Error("Failed to save");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setEditing(false);
      toast({ title: "Social links saved!" });
    },
    onError: () => toast({ title: "Failed to save links", variant: "destructive" }),
  });

  const hasAny = SOCIAL_CONFIG.some(s => links[s.key]);

  return (
    <div className="glass-card rounded-2xl overflow-hidden" data-testid="section-social-media">
      <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 shrink-0" style={{ color: "var(--terra)" }} />
          <h2 className="font-display text-sm font-bold text-foreground">Social Media</h2>
        </div>
        {!editing ? (
          <button
            onClick={() => { setDraft({ instagram: links.instagram ?? "", twitter: links.twitter ?? "", linkedin: links.linkedin ?? "" }); setEditing(true); }}
            className="text-xs font-semibold"
            style={{ color: "var(--terra)" }}
            data-testid="button-edit-social"
          >
            {hasAny ? "Edit" : "+ Add"}
          </button>
        ) : (
          <div className="flex items-center gap-3">
            <button onClick={() => setEditing(false)} className="text-xs text-muted-foreground" data-testid="button-cancel-social">Cancel</button>
            <button
              onClick={() => mutation.mutate(draft)}
              disabled={mutation.isPending}
              className="text-xs font-bold disabled:opacity-50"
              style={{ color: "var(--terra)" }}
              data-testid="button-save-social"
            >
              {mutation.isPending ? "Saving…" : "Save"}
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="px-5 py-4 space-y-4">
          {SOCIAL_CONFIG.map(s => (
            <div key={s.key}>
              <label className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5 block">
                <span>{s.icon}</span>{s.label}
              </label>
              <div className="flex items-center rounded-lg overflow-hidden border" style={{ borderColor: "var(--warm-border)", background: "var(--cream)" }}>
                <span className="px-3 py-2 text-xs text-muted-foreground border-r shrink-0" style={{ borderColor: "var(--warm-border)" }}>{s.prefix}</span>
                <input
                  type="text"
                  value={draft[s.key]}
                  onChange={e => setDraft(d => ({ ...d, [s.key]: e.target.value.replace(/^@/, "") }))}
                  placeholder={s.placeholder}
                  className="flex-1 px-3 py-2 text-sm text-foreground bg-transparent focus:outline-none"
                  data-testid={`input-social-${s.key}`}
                />
              </div>
            </div>
          ))}
        </div>
      ) : hasAny ? (
        <div className="px-5 py-3 space-y-3">
          {SOCIAL_CONFIG.filter(s => links[s.key]).map(s => (
            <a
              key={s.key}
              href={`https://${s.prefix}${links[s.key]}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 py-1 group"
              data-testid={`link-social-${s.key}`}
            >
              <span className="text-lg leading-none">{s.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{s.label}</p>
                <p className="text-sm font-semibold truncate" style={{ color: "var(--terra)" }}>@{links[s.key]}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </a>
          ))}
        </div>
      ) : (
        <p className="px-5 py-4 text-sm text-muted-foreground" data-testid="text-no-social">
          No social media accounts linked. Tap "+ Add" to connect yours.
        </p>
      )}
    </div>
  );
}

/* ─── quick action links ───────────────────────────────────────── */
function QuickActions({ user }: { user: User }) {
  const [, navigate] = useLocation();
  const { logout, isLoggingOut } = useAuth();

  const { data: adminStatus } = useQuery<{ configured: boolean; isCurrentUserAdmin: boolean }>({
    queryKey: ["/api/admin/status"], retry: false,
  });
  const isAdmin = adminStatus?.isCurrentUserAdmin === true;

  const { data: adminJoinRequests } = useQuery<{ id: string; status: string; markedDone?: boolean }[]>({
    queryKey: ["/api/admin/join-requests"], enabled: isAdmin, retry: false, staleTime: 1000 * 60 * 2,
  });
  const { data: adminProposalCount } = useQuery<{ count: number }>({
    queryKey: ["/api/admin/club-proposals/pending-count"], enabled: isAdmin, retry: false, staleTime: 1000 * 60 * 2,
  });
  const adminPendingCount =
    (adminJoinRequests ?? []).filter(r => r.status === "pending" && !r.markedDone).length +
    (adminProposalCount?.count ?? 0);

  const isOrganiserOrAdmin = user.role === "organiser" || user.role === "admin" || isAdmin;

  const linkRow = (
    href: string,
    icon: React.ReactNode,
    label: string,
    sub: string,
    badge?: number,
    testId?: string,
  ) => (
    <Link href={href} data-testid={testId ?? `link-${label.toLowerCase().replace(/ /g, "-")}`}>
      <div className="flex items-center gap-4 p-4 glass-card rounded-2xl">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--terra-pale)" }}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-display text-sm font-bold" style={{ color: "var(--terra)" }}>{label}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
        </div>
        {badge != null && badge > 0 && (
          <span className="flex items-center justify-center rounded-full text-white font-bold shrink-0 text-[11px] px-1.5 h-5 min-w-5" style={{ background: "var(--terra)" }} data-testid="badge-admin-pending">
            {badge > 99 ? "99+" : badge}
          </span>
        )}
        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
      </div>
    </Link>
  );

  return (
    <div className="space-y-3" data-testid="section-quick-actions">
      {isAdmin && linkRow("/admin", <ShieldCheck className="w-5 h-5" style={{ color: "var(--terra)" }} />, "Admin Dashboard", "Manage users, clubs & platform settings", adminPendingCount, "link-admin-dashboard")}
      {isOrganiserOrAdmin && linkRow("/organizer", <LayoutDashboard className="w-5 h-5" style={{ color: "var(--terra)" }} />, "Organiser Dashboard", "Manage your clubs, events & members", undefined, "link-organiser-dashboard")}
      {!isOrganiserOrAdmin && linkRow("/explore", <PlusCircle className="w-5 h-5" style={{ color: "var(--terra)" }} />, "Propose a Club", "Start your own community around a hobby", undefined, "link-propose-club")}
      {linkRow("/my-clubs", <Users className="w-5 h-5" style={{ color: "var(--terra)" }} />, "My Clubs", "Your communities and upcoming events", undefined, "link-my-clubs")}
      {linkRow("/my-payments", <Ticket className="w-5 h-5" style={{ color: "var(--terra)" }} />, "My Payments", "View your ticket purchase history", undefined, "link-my-payments")}

      {/* redo quiz + sign out row */}
      <div className="flex gap-2 flex-wrap">
        {user.quizCompleted && (
          <button onClick={() => navigate("/onboarding")}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md glass-card text-xs font-semibold text-muted-foreground"
            data-testid="button-redo-quiz">
            <RefreshCw className="w-3.5 h-3.5" />Redo Quiz
          </button>
        )}
        <button onClick={() => logout()} disabled={isLoggingOut}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md glass-card text-xs font-semibold text-muted-foreground disabled:opacity-50"
          data-testid="button-logout">
          {isLoggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LogOut className="w-3.5 h-3.5" />}
          {isLoggingOut ? "Signing out…" : "Sign Out"}
        </button>
      </div>
    </div>
  );
}

/* ─── interfaces ───────────────────────────────────────────────── */
interface UserRsvp {
  id: string;
  eventId: string;
  eventTitle: string;
  eventStartsAt: string;
  eventLocation: string;
  clubName: string;
  clubEmoji: string;
  status: string;
  checkedIn?: boolean | null;
  checkedInAt?: string | null;
}

/* ─── user events ──────────────────────────────────────────────── */
function UserEvents({ rsvps }: { rsvps: UserRsvp[] }) {
  const now = new Date();
  const upcomingRsvps = rsvps.filter(r => new Date(r.eventStartsAt) > now);
  const pastRsvps     = rsvps.filter(r => new Date(r.eventStartsAt) <= now);

  if (upcomingRsvps.length === 0 && pastRsvps.length === 0) return null;

  return (
    <div className="mt-6">
      {upcomingRsvps.length > 0 && (
        <>
          <h2 className="font-display text-lg font-bold text-foreground mb-4" data-testid="text-your-events-title">
            Your Upcoming Events ({upcomingRsvps.length})
          </h2>
          <div className="space-y-2 mb-6" data-testid="list-user-events">
            {upcomingRsvps.map(rsvp => <EventTicketCard key={rsvp.id} rsvp={rsvp} isPast={false} />)}
          </div>
        </>
      )}
      {pastRsvps.length > 0 && (
        <>
          <h2 className="font-display text-lg font-bold text-foreground mb-4" data-testid="text-past-events-title">
            Past Events ({pastRsvps.length})
          </h2>
          <div className="space-y-2" data-testid="list-past-events">
            {pastRsvps.map(rsvp => <EventTicketCard key={rsvp.id} rsvp={rsvp} isPast={true} />)}
          </div>
        </>
      )}
    </div>
  );
}

function EventTicketCard({ rsvp, isPast }: { rsvp: UserRsvp; isPast: boolean }) {
  const [showTicket, setShowTicket] = useState(false);
  const d = new Date(rsvp.eventStartsAt);

  return (
    <div className={`glass-card rounded-2xl overflow-hidden ${isPast ? "opacity-60" : ""}`} data-testid={`card-rsvp-event-${rsvp.eventId}`}>
      <div className="flex items-center gap-4 p-4">
        <div className="text-2xl shrink-0">{rsvp.clubEmoji}</div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm text-foreground">{rsvp.eventTitle}</div>
          <div className="text-xs text-muted-foreground mt-0.5">{rsvp.clubName}</div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} · {d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{rsvp.eventLocation}</span>
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1.5">
          {isPast ? (
            rsvp.checkedIn
              ? <span className="text-xs font-semibold flex items-center gap-1" style={{ color: "var(--green-accent)" }} data-testid={`badge-attended-${rsvp.eventId}`}><CheckCircle2 className="w-3 h-3" /> Attended</span>
              : <span className="text-xs font-semibold flex items-center gap-1 text-muted-foreground" data-testid={`badge-missed-${rsvp.eventId}`}><XCircle className="w-3 h-3" /> Missed</span>
          ) : (
            <>
              <span className="text-xs font-semibold flex items-center gap-1" style={{ color: "var(--green-accent)" }}><Check className="w-3 h-3" /> Going</span>
              <button onClick={() => setShowTicket(!showTicket)}
                className="flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg"
                style={{ background: "var(--terra-pale)", color: "var(--terra)" }}
                data-testid={`button-show-ticket-${rsvp.eventId}`}>
                <Ticket className="w-3 h-3" />{showTicket ? "Hide" : "Ticket"}
                <ChevronDown className={`w-3 h-3 transition-transform ${showTicket ? "rotate-180" : ""}`} />
              </button>
            </>
          )}
        </div>
      </div>

      {showTicket && !isPast && (
        <div className="px-4 pb-4 pt-0">
          <div className="rounded-xl p-4 text-center" style={{ background: "var(--cream)", border: "1.5px dashed var(--warm-border)" }} data-testid={`ticket-qr-${rsvp.eventId}`}>
            {(() => {
              const tok = localStorage.getItem(`ticket-token-${rsvp.id}`);
              if (!tok) return (
                <div className="w-[200px] h-[200px] mx-auto mb-3 flex flex-col items-center justify-center gap-2 text-muted-foreground" data-testid={`div-qr-unavailable-${rsvp.eventId}`}>
                  <Ticket className="w-8 h-8 opacity-40" />
                  <p className="text-xs">Ticket QR only available on the device used to RSVP</p>
                </div>
              );
              return <img src={`/api/rsvps/${rsvp.id}/qr?token=${encodeURIComponent(tok)}`} alt="QR Ticket" className="w-[200px] h-[200px] mx-auto mb-3 rounded-lg" style={{ imageRendering: "pixelated" }} data-testid={`img-qr-${rsvp.eventId}`} />;
            })()}
            <p className="text-xs font-semibold text-foreground mb-0.5">{rsvp.eventTitle}</p>
            <p className="text-[11px] text-muted-foreground">Show this at the door</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── joined clubs ─────────────────────────────────────────────── */
function JoinedClubs({ userId, joinRequests }: { userId: string; joinRequests: any[] }) {
  const { toast } = useToast();
  const { data: clubsData } = useQuery<{ clubs: Club[]; total: number; page: number; limit: number }>({
    queryKey: ["/api/clubs"],
  });
  const clubs = clubsData?.clubs ?? [];

  const leaveMutation = useMutation({
    mutationFn: async (clubId: string) => {
      const res = await apiRequest("DELETE", `/api/clubs/${clubId}/leave`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/join-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clubs"] });
      toast({ title: "You've left the club" });
    },
    onError: () => toast({ title: "Failed to leave club", variant: "destructive" }),
  });

  const [confirmingLeaveId, setConfirmingLeaveId] = useState<string | null>(null);
  const approvedRequests = joinRequests.filter(r => r.status === "approved");
  const pendingRequests  = joinRequests.filter(r => r.status === "pending");
  const approvedClubs    = clubs.filter(c => approvedRequests.some(r => r.clubId === c.id));
  const pendingClubs     = clubs.filter(c => pendingRequests.some(r => r.clubId === c.id));

  return (
    <div className="mt-6">
      <h2 className="font-display text-lg font-bold text-foreground mb-4" data-testid="text-joined-clubs-title">
        Your Clubs ({approvedClubs.length})
      </h2>

      {approvedClubs.length === 0 && pendingClubs.length === 0 ? (
        <div className="text-center py-12 glass-card rounded-2xl" data-testid="text-no-joined-clubs">
          <div className="text-5xl mb-3">🏕️</div>
          <h3 className="text-lg font-semibold mb-1 text-foreground">No clubs yet</h3>
          <p className="text-sm mb-4" style={{ color: "var(--muted-warm)" }}>Find a hobby community and join your first club.</p>
          <Link href="/explore" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-white" style={{ background: "var(--terra)" }} data-testid="link-explore-clubs">
            Explore Clubs
          </Link>
        </div>
      ) : (
        <>
          {approvedClubs.length > 0 && (
            <div className="space-y-3 mb-6" data-testid="list-joined-clubs">
              {approvedClubs.map(club => {
                return (
                  <div key={club.id} className="flex items-center gap-4 p-4 glass-card rounded-2xl" data-testid={`card-joined-club-${club.id}`}>
                    <Link href={`/club/${club.id}`} className="text-3xl shrink-0">{club.emoji}</Link>
                    <div className="flex-1 min-w-0">
                      <Link href={`/club/${club.id}`}>
                        <div className="font-semibold text-sm text-foreground" data-testid={`text-club-name-${club.id}`}>{club.name}</div>
                      </Link>
                      <div className="text-xs text-muted-foreground mt-0.5">{club.category} · {club.memberCount} members</div>
                      <div className="flex items-center gap-1 text-xs mt-0.5" style={{ color: "var(--green-accent)" }}><CheckCircle2 className="w-3 h-3" /> Member</div>
                    </div>
                    {confirmingLeaveId === club.id ? (
                      <div className="shrink-0 flex items-center gap-1.5">
                        <button onClick={() => { leaveMutation.mutate(club.id); setConfirmingLeaveId(null); }} disabled={leaveMutation.isPending}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-destructive/10 text-destructive"
                          data-testid={`button-confirm-leave-${club.id}`}>{leaveMutation.isPending ? "…" : "Leave"}</button>
                        <button onClick={() => setConfirmingLeaveId(null)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-muted-foreground"
                          style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
                          data-testid={`button-cancel-leave-${club.id}`}>Cancel</button>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmingLeaveId(club.id)} className="shrink-0 p-2 rounded-lg text-muted-foreground hover:text-destructive transition-colors" data-testid={`button-leave-club-${club.id}`}>
                        <LogOut className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {pendingClubs.length > 0 && (
            <>
              <h2 className="font-display text-lg font-bold text-foreground mb-4" data-testid="text-pending-clubs-title">Pending Requests ({pendingClubs.length})</h2>
              <div className="space-y-3 mb-6" data-testid="list-pending-clubs">
                {pendingClubs.map(club => (
                  <div key={club.id} className="flex items-center gap-4 p-4 glass-card rounded-2xl" data-testid={`card-pending-club-${club.id}`}>
                    <Link href={`/club/${club.id}`} className="text-3xl shrink-0">{club.emoji}</Link>
                    <div className="flex-1 min-w-0">
                      <Link href={`/club/${club.id}`}><div className="font-semibold text-sm text-foreground">{club.name}</div></Link>
                      <div className="text-xs text-muted-foreground mt-0.5">{club.category}</div>
                      <div className="flex items-center gap-1 text-xs mt-0.5" style={{ color: "var(--gold)" }}><Clock3 className="w-3 h-3" /> Awaiting approval</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {joinRequests.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-lg font-bold text-foreground mb-4" data-testid="text-request-history-title">Request History ({joinRequests.length})</h2>
          <div className="space-y-2" data-testid="list-request-history">
            {joinRequests.map(req => {
              const status = req.status || "pending";
              return (
                <div key={req.id} className="flex items-center gap-3 p-3 glass-card rounded-2xl" data-testid={`row-request-${req.id}`}>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-medium text-foreground">{req.clubName}</span>
                    <span className="text-xs text-muted-foreground ml-2">{req.createdAt ? new Date(req.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}</span>
                  </div>
                  {status === "approved" ? <span className="text-xs font-semibold flex items-center gap-1" style={{ color: "var(--green-accent)" }} data-testid={`text-status-${req.id}`}><CheckCircle2 className="w-3 h-3" /> Approved</span>
                    : status === "rejected" ? <span className="text-xs font-semibold flex items-center gap-1 text-destructive" data-testid={`text-status-${req.id}`}><XCircle className="w-3 h-3" /> Rejected</span>
                    : <span className="text-xs font-semibold flex items-center gap-1" style={{ color: "var(--gold)" }} data-testid={`text-status-${req.id}`}><Clock3 className="w-3 h-3" /> Pending</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── attendance section ───────────────────────────────────────── */
function AttendanceSection() {
  const { data: stats = [], isLoading } = useQuery<{ clubId: string; clubName: string; clubEmoji: string; totalRsvps: number; attended: number }[]>({
    queryKey: ["/api/user/attendance-stats"],
    queryFn: async () => { const r = await apiRequest("GET", "/api/user/attendance-stats"); return r.json(); },
  });

  if (isLoading || stats.length === 0) return null;

  return (
    <div className="mt-8 pb-2" data-testid="section-attendance">
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="w-4 h-4" style={{ color: "var(--terra)" }} />
        <h2 className="font-display text-lg font-bold text-foreground" data-testid="text-attendance-title">Attendance History</h2>
      </div>
      <div className="space-y-3">
        {stats.map(stat => {
          const pct = stat.totalRsvps > 0 ? Math.round((stat.attended / stat.totalRsvps) * 100) : 0;
          return (
            <div key={stat.clubId} className="glass-card rounded-2xl p-4 flex items-center gap-4" data-testid={`card-attendance-${stat.clubId}`}>
              <div className="text-2xl shrink-0">{stat.clubEmoji}</div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-foreground truncate">{stat.clubName}</div>
                <div className="flex items-center gap-3 mt-1">
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--warm-border)" }}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--terra)" }} />
                  </div>
                  <span className="text-xs font-bold shrink-0" style={{ color: "var(--terra)" }} data-testid={`text-attendance-pct-${stat.clubId}`}>{pct}%</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-sm font-bold text-foreground" data-testid={`text-attended-${stat.clubId}`}>{stat.attended}/{stat.totalRsvps}</div>
                <div className="text-[11px] text-muted-foreground">attended</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── my proposals ─────────────────────────────────────────────── */
function MyProposals({ proposals }: { proposals: { id: string; clubName: string; category: string; status: string; reviewNote: string | null; createdAt: string }[] }) {
  if (proposals.length === 0) return null;

  const statusConfig: Record<string, { label: string; bg: string; color: string }> = {
    pending:  { label: "Under Review",  bg: "rgba(251,191,36,0.12)",  color: "#92400e" },
    approved: { label: "Approved",      bg: "rgba(22,163,74,0.12)",   color: "#15803d" },
    rejected: { label: "Not Approved",  bg: "rgba(239,68,68,0.12)",   color: "#dc2626" },
  };

  return (
    <div className="mt-8" data-testid="section-my-proposals">
      <div className="flex items-center gap-2 mb-4">
        <Clock3 className="w-4 h-4" style={{ color: "var(--terra)" }} />
        <h2 className="font-display text-lg font-bold text-foreground" data-testid="text-proposals-title">My Club Proposals</h2>
      </div>
      <div className="space-y-3">
        {proposals.map(p => {
          const cfg = statusConfig[p.status] || statusConfig.pending;
          return (
            <div key={p.id} className="glass-card rounded-2xl p-4" data-testid={`proposal-${p.id}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-display font-bold text-foreground truncate">{p.clubName}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{p.category}</p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold" style={{ background: cfg.bg, color: cfg.color }} data-testid={`proposal-status-${p.id}`}>{cfg.label}</span>
              </div>
              {p.status === "rejected" && p.reviewNote && (
                <p className="text-xs mt-2 p-2 rounded-lg" style={{ background: "rgba(239,68,68,0.06)", color: "#dc2626" }}>{p.reviewNote}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ─── kudos received ───────────────────────────────────────────── */
function KudosReceived({ userId }: { userId: string }) {
  const { data: kudos = [] } = useQuery<{ id: string; kudoType: string; eventTitle: string; createdAt: string | null }[]>({
    queryKey: ["/api/user/kudos"],
    queryFn: async () => { const r = await apiRequest("GET", "/api/user/kudos"); return r.json(); },
    enabled: !!userId,
  });

  return (
    <div className="mt-8" data-testid="section-kudos-received">
      <div className="flex items-center gap-2 mb-4">
        <Medal className="w-4 h-4" style={{ color: "var(--terra)" }} />
        <h2 className="font-display text-lg font-bold text-foreground" data-testid="text-kudos-title">Kudos Received</h2>
        {kudos.length > 0 && <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: "var(--terra-pale)", color: "var(--terra)" }}>{kudos.length}</span>}
      </div>
      {kudos.length === 0 ? (
        <div className="glass-card rounded-2xl p-6 text-center" data-testid="text-no-kudos">
          <span className="text-3xl block mb-2">🏅</span>
          <p className="text-sm font-semibold text-foreground mb-1">No kudos yet</p>
          <p className="text-xs text-muted-foreground">Attend events to earn kudos from fellow members.</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2" data-testid="list-kudos">
          {kudos.map(kudo => (
            <div key={kudo.id} className="flex items-center gap-2 px-3 py-2 rounded-full text-sm font-semibold"
              style={{ background: "rgba(251,191,36,0.12)", color: "#92400e", border: "1px solid rgba(251,191,36,0.4)" }}
              data-testid={`badge-kudo-${kudo.id}`}>
              <Medal className="w-3.5 h-3.5 shrink-0" />
              <span>{kudo.kudoType}</span>
              <span className="text-[11px] opacity-70 truncate max-w-[120px]">· {kudo.eventTitle}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
