import { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link, useLocation } from "wouter";
import { Calendar, Check, Copy, Image, Globe, Pencil, IndianRupee, CheckCircle2, AlertCircle, Plus, Megaphone, Users, Share2, PartyPopper, AlignLeft, X } from "lucide-react";
import type { Club, Event } from "@shared/schema";

type TabKey = "overview" | "requests" | "insights" | "events" | "content" | "edit" | "announcements" | "earnings";

export default function OverviewTab({ club, user, setActiveTab, setContentInitialSection }: {
  club: Club;
  user: any;
  setActiveTab: (tab: TabKey) => void;
  setContentInitialSection?: (s: "faqs" | "schedule" | "moments") => void;
}) {
  return (
    <div className="space-y-4" data-testid="section-club-overview">
      <ClubOverview club={club} user={user} setActiveTab={setActiveTab} setContentInitialSection={setContentInitialSection} />
    </div>
  );
}

function SetupChecklist({ club, events, setActiveTab }: {
  club: Club;
  events: (Event & { rsvpCount: number })[];
  setActiveTab: (tab: TabKey) => void;
}) {
  const { toast } = useToast();
  const lsKey = `tribeup_share_dismissed_${club.id}`;
  const [shareDismissed, setShareDismissed] = useState(() => {
    try { return localStorage.getItem(lsKey) === "1"; } catch { return false; }
  });
  const dismissShare = useCallback(() => {
    try { localStorage.setItem(lsKey, "1"); } catch { /* noop */ }
    setShareDismissed(true);
  }, [lsKey]);

  const clubLink = club.slug
    ? `${window.location.origin}/c/${club.slug}`
    : `${window.location.origin}/club/${club.id}`;

  const copyLink = () => {
    navigator.clipboard.writeText(clubLink)
      .then(() => toast({ description: "Club link copied!" }))
      .catch(() => toast({ description: "Could not copy — copy the link manually.", variant: "destructive" }));
  };

  const hasCoverPhoto = !!club.coverImageUrl;
  const hasDescription = !!(club.fullDesc && club.fullDesc.trim().length > 0);
  const hasEvent = events.length > 0;
  const steps = [
    {
      id: "cover",
      done: hasCoverPhoto,
      icon: Image,
      label: "Add a cover photo",
      action: () => setActiveTab("edit"),
      actionLabel: "Add photo →",
      testId: "checklist-add-cover",
    },
    {
      id: "description",
      done: hasDescription,
      icon: AlignLeft,
      label: "Write a club description",
      action: () => setActiveTab("edit"),
      actionLabel: "Write now →",
      testId: "checklist-add-description",
    },
    {
      id: "event",
      done: hasEvent,
      icon: Calendar,
      label: "Schedule your first event",
      action: () => setActiveTab("events"),
      actionLabel: "Create event →",
      testId: "checklist-create-event",
    },
    {
      id: "share",
      done: shareDismissed,
      icon: Share2,
      label: "Share your club link",
      action: copyLink,
      actionLabel: "Copy link →",
      testId: "checklist-share-link",
    },
  ];

  const doneCount = steps.filter(s => s.done).length;
  const allDone = doneCount === steps.length;

  if (allDone) {
    return (
      <div
        className="flex items-center gap-2.5 px-4 py-3 rounded-[14px]"
        style={{ background: "rgba(34,197,94,0.08)", border: "1.5px solid rgba(34,197,94,0.25)" }}
        data-testid="card-setup-complete"
      >
        <PartyPopper className="w-4 h-4 text-green-600 shrink-0" />
        <span className="text-sm font-semibold text-green-700">Setup complete — your club is ready to go!</span>
      </div>
    );
  }

  const progressPct = Math.round((doneCount / steps.length) * 100);

  return (
    <div
      className="rounded-[18px] p-5 space-y-4"
      style={{ background: "var(--ink)" }}
      data-testid="card-setup-checklist"
    >
      <div>
        <p className="text-[10px] font-bold tracking-[2px] uppercase mb-1" style={{ color: "var(--terra-light)" }}>Your club is live!</p>
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-base font-bold text-white leading-tight">Get your club ready</h3>
          <span className="text-[11px] font-semibold shrink-0 mt-0.5" style={{ color: "var(--terra-light)" }}>{doneCount}/{steps.length}</span>
        </div>
        <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.12)" }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%`, background: "var(--terra)" }}
          />
        </div>
      </div>

      <div className="space-y-2">
        {steps.map(step => {
          const Icon = step.icon;
          return (
            <div
              key={step.id}
              className="flex items-center gap-3"
              data-testid={`checklist-row-${step.id}`}
            >
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all duration-300"
                style={{
                  background: step.done ? "var(--terra)" : "rgba(255,255,255,0.12)",
                  boxShadow: step.done ? "0 0 0 3px rgba(255,255,255,0.12)" : "none",
                }}
              >
                {step.done
                  ? <Check className="w-3.5 h-3.5 text-white" />
                  : <Icon className="w-3.5 h-3.5 text-white/50" />
                }
              </div>
              {step.done ? (
                <span className="text-sm text-white/40 line-through">{step.label}</span>
              ) : (
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <button
                    onClick={step.action}
                    className="text-sm font-semibold text-white underline underline-offset-2 text-left"
                    data-testid={step.testId}
                  >
                    {step.label}
                  </button>
                  {step.id !== "share" && (
                    <span className="text-[11px] text-white/40 shrink-0">{step.actionLabel}</span>
                  )}
                  {step.id === "share" && (
                    <div className="flex items-center gap-1.5 ml-auto shrink-0">
                      <button
                        onClick={copyLink}
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-md"
                        style={{ background: "rgba(255,255,255,0.12)", color: "var(--terra-light)" }}
                        data-testid="checklist-copy-club-link"
                      >
                        Copy
                      </button>
                      <button
                        onClick={dismissShare}
                        className="text-white/30 hover:text-white/60 transition-colors"
                        title="Mark as done"
                        data-testid="checklist-dismiss-share"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ClubOverview({ club, user, setActiveTab, setContentInitialSection }: { club: Club; user: any; setActiveTab: (tab: TabKey) => void; setContentInitialSection?: (s: "faqs" | "schedule" | "moments") => void }) {
  const { toast } = useToast();

  const { data: clubEvents = [] } = useQuery<(Event & { rsvpCount: number })[]>({
    queryKey: ["/api/clubs", club.id, "events"],
    queryFn: async () => {
      const res = await fetch(`/api/clubs/${club.id}/events`);
      if (!res.ok) return [];
      return res.json();
    },
  });

  const { data: pendingData } = useQuery<{ count: number }>({
    queryKey: ["/api/organizer/clubs", club.id, "pending-count"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/organizer/clubs/${club.id}/pending-count`);
      return res.json();
    },
  });

  const pendingCount = pendingData?.count ?? 0;

  const clubLink = club.slug
    ? `${window.location.origin}/c/${club.slug}`
    : `${window.location.origin}/club/${club.id}`;
  const copyClubLink = () => {
    navigator.clipboard.writeText(clubLink).then(() => {
      toast({ description: "Club link copied!" });
    });
  };

  const quickActions = [
    {
      icon: Plus,
      label: "Create Event",
      sublabel: "Schedule a meetup",
      action: () => setActiveTab("events"),
      badge: 0,
      testId: "quick-action-create-event",
    },
    {
      icon: Megaphone,
      label: "Announce",
      sublabel: "Message all members",
      action: () => setActiveTab("announcements"),
      badge: 0,
      testId: "quick-action-announce",
    },
    {
      icon: Users,
      label: "Members",
      sublabel: pendingCount > 0 ? `${pendingCount} waiting` : `${club.memberCount} joined`,
      action: () => setActiveTab("requests"),
      badge: pendingCount,
      testId: "quick-action-members",
    },
    {
      icon: Share2,
      label: "Share Club",
      sublabel: "Copy invite link",
      action: copyClubLink,
      badge: 0,
      testId: "quick-action-share",
    },
  ];

  return (
    <>
      {/* ── Setup Checklist (first if incomplete) ── */}
      <SetupChecklist club={club} events={clubEvents} setActiveTab={setActiveTab} />

      {/* ── Quick Actions 2×2 grid ── */}
      <div className="grid grid-cols-2 gap-3" data-testid="section-quick-actions">
        {quickActions.map(({ icon: Icon, label, sublabel, action, badge, testId }) => (
          <button
            key={label}
            onClick={action}
            className="flex items-center gap-3 px-4 py-4 rounded-[16px] text-left relative transition-all active:scale-[0.97]"
            style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
            data-testid={testId}
          >
            {badge > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full text-[10px] font-bold text-black flex items-center justify-center" style={{ background: "var(--terra)" }}>
                {badge}
              </span>
            )}
            <div className="w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0" style={{ background: "var(--terra-pale)" }}>
              <Icon className="w-4.5 h-4.5" style={{ width: 18, height: 18, color: "var(--terra)" }} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-foreground truncate">{label}</div>
              <div className="text-[11px] text-muted-foreground truncate mt-0.5">{sublabel}</div>
            </div>
          </button>
        ))}
      </div>

      {/* ── Stats row ── */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] rounded-[16px] p-4 text-center">
          <div className="text-2xl font-bold text-[var(--terra)] font-mono" data-testid="text-overview-members">{club.memberCount}</div>
          <div className="text-[10px] font-semibold text-muted-foreground mt-1 uppercase tracking-wide">Members</div>
        </div>
        <div className="bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] rounded-[16px] p-4 text-center">
          <div className="text-2xl font-bold text-[var(--terra)] font-mono" data-testid="text-overview-events">
            {clubEvents.filter(e => !e.isCancelled).length}
          </div>
          <div className="text-[10px] font-semibold text-muted-foreground mt-1 uppercase tracking-wide">Events</div>
        </div>
        <div className="bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] rounded-[16px] p-4 text-center">
          <div className="text-2xl font-bold text-[var(--terra)] font-mono" data-testid="text-overview-founding">
            {club.foundingTaken ?? 0}/{club.foundingTotal ?? 20}
          </div>
          <div className="text-[10px] font-semibold text-muted-foreground mt-1 uppercase tracking-wide">Founding</div>
        </div>
      </div>

      <PublicPageCard club={club} />
      <EarningsCard club={club} />
    </>
  );
}

function PublicPageCard({ club }: { club: Club }) {
  const { toast } = useToast();
  const publicUrl = club.slug ? `${window.location.origin}/c/${club.slug}` : null;
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (publicUrl) {
      navigator.clipboard.writeText(publicUrl).then(() => {
        setCopied(true);
        toast({ description: "Public page URL copied!" });
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  return (
    <div className="rounded-md p-4 space-y-3" style={{ borderRadius: 18, background: "linear-gradient(135deg, var(--terra-pale), rgba(255,255,255,0.03))", border: "1.5px solid rgba(255,255,255,0.1)" }} data-testid="card-public-page">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--terra)", color: "#000" }}>
          <Globe className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-display text-sm font-bold text-foreground">Public Page</div>
          <p className="text-xs text-[var(--muted-warm)] mt-0.5">
            {publicUrl ? "Share this link anywhere" : "Set up a shareable page for your club"}
          </p>
        </div>
      </div>

      {publicUrl && (
        <div className="rounded-lg px-3 py-2 flex items-center gap-2" style={{ background: "var(--ink)", border: "1.5px solid var(--ink)" }}>
          <span className="text-xs font-mono truncate flex-1 text-white/80" data-testid="text-public-url">{publicUrl}</span>
          <button onClick={handleCopy} className="shrink-0 text-white/60" data-testid="button-copy-public-url">
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      <div className="flex gap-2">
        {publicUrl && (
          <a href={`/c/${club.slug}`} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold text-foreground" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }} data-testid="link-view-page">
            <Globe className="w-3.5 h-3.5" /> View Page
          </a>
        )}
        <Link href={`/organizer/page-builder?club=${club.id}`} className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-black" style={{ background: "var(--terra)", textDecoration: "none" }} data-testid="link-edit-page">
          <Pencil className="w-3.5 h-3.5" /> Edit Page
        </Link>
      </div>
    </div>
  );
}

function EarningsCard({ club }: { club: Club }) {
  const [, navigate] = useLocation();
  const { data: earnings, isLoading } = useQuery<{
    totalTransferred: number;
    totalPending: number;
    totalFailed: number;
    recentTransactions: { id: string; eventTitle?: string; baseAmount: number; platformFee: number; status: string; createdAt: string }[];
  }>({
    queryKey: ["/api/organizer/clubs", club.id, "earnings"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/organizer/clubs/${club.id}/earnings`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const fmt = (p: number) => `₹${(p / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  if (isLoading) {
    return (
      <div className="h-28 rounded-[18px] animate-pulse" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }} />
    );
  }

  const total = (earnings?.totalTransferred ?? 0) + (earnings?.totalPending ?? 0) + (earnings?.totalFailed ?? 0);
  if (!earnings || total === 0) return null;

  const statusColor: Record<string, string> = {
    transferred: "text-green-700",
    pending: "text-amber-700",
    failed: "text-red-700",
  };

  return (
    <div className="rounded-[18px] p-4" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }} data-testid="card-earnings-overview">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <IndianRupee className="w-4 h-4 text-[var(--terra)]" />
          <span className="text-sm font-bold text-foreground">Earnings</span>
        </div>
        <button
          onClick={() => navigate(`/organizer/earnings?club=${club.id}`)}
          className="text-[11px] font-semibold"
          style={{ color: "var(--terra)" }}
          data-testid="link-view-all-earnings"
        >
          View full history →
        </button>
      </div>
      <div className={`grid gap-2 mb-3 ${earnings.totalFailed > 0 ? "grid-cols-3" : "grid-cols-2"}`}>
        <div className="rounded-xl px-3 py-2" style={{ background: "rgba(22,163,74,0.06)", border: "1px solid rgba(22,163,74,0.2)" }}>
          <div className="flex items-center gap-1 mb-0.5">
            <CheckCircle2 className="w-3 h-3 text-green-600" />
            <span className="text-[10px] font-bold text-green-700">Transferred</span>
          </div>
          <div className="font-bold text-green-800 text-sm">{fmt(earnings.totalTransferred)}</div>
        </div>
        <div className="rounded-xl px-3 py-2" style={{ background: earnings.totalPending > 0 ? "rgba(245,158,11,0.06)" : "var(--cream)", border: `1px solid ${earnings.totalPending > 0 ? "rgba(245,158,11,0.25)" : "var(--warm-border)"}` }}>
          <div className="flex items-center gap-1 mb-0.5">
            <AlertCircle className="w-3 h-3 text-amber-600" />
            <span className="text-[10px] font-bold text-amber-700">Pending</span>
          </div>
          <div className="font-bold text-amber-800 text-sm">{fmt(earnings.totalPending)}</div>
        </div>
        {earnings.totalFailed > 0 && (
          <div className="rounded-xl px-3 py-2" style={{ background: "rgba(220,38,38,0.05)", border: "1px solid rgba(220,38,38,0.2)" }}>
            <div className="flex items-center gap-1 mb-0.5">
              <AlertCircle className="w-3 h-3 text-red-600" />
              <span className="text-[10px] font-bold text-red-700">Failed</span>
            </div>
            <div className="font-bold text-red-700 text-sm">{fmt(earnings.totalFailed)}</div>
            <div className="text-[10px] text-red-600 mt-0.5">Contact admin</div>
          </div>
        )}
      </div>
      {earnings.recentTransactions.length > 0 && (
        <div className="space-y-0">
          {earnings.recentTransactions.slice(0, 5).map((tx, i) => (
            <div key={tx.id} className="flex items-center justify-between text-xs py-1.5" style={{ borderTop: "1px solid var(--warm-border)" }}>
              <div className="flex-1 mr-2 min-w-0">
                <div className="text-foreground truncate font-medium">{tx.eventTitle || "Event"}</div>
                <div className="text-[10px] text-[var(--muted-warm)]">{new Date(tx.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-semibold text-foreground">{fmt(tx.baseAmount)}</div>
                <div className={`text-[10px] font-medium capitalize ${statusColor[tx.status] ?? "text-[var(--muted-warm)]"}`}>{tx.status}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
