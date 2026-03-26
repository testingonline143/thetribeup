import { useState, useCallback, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, MapPin, Calendar, PlusCircle, X, Loader2, CheckCircle2, Star, Users, ChevronDown } from "lucide-react";
import NotificationBell from "@/components/notification-bell";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { CATEGORIES, CITIES, CATEGORY_EMOJI } from "@shared/schema";
import type { Club, PlatformCity } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

const PAGE_SIZE = 20;
const ALL_CATEGORIES = ["All", ...CATEGORIES];

const CATEGORY_BG: Record<string, string> = {
  Running: "linear-gradient(135deg,#1a1a2e,#16213e)",
  Cycling: "linear-gradient(135deg,#0d1b2a,#1b4332)",
  Trekking: "linear-gradient(135deg,#1a2e1a,#2d4a22)",
  Yoga: "linear-gradient(135deg,#2a1a2e,#4a1942)",
  Photography: "linear-gradient(135deg,#1a1a1a,#2d2d2d)",
  Reading: "linear-gradient(135deg,#1a1a2e,#2e2a1a)",
  Art: "linear-gradient(135deg,#2e1a1a,#4a1a2e)",
  Badminton: "linear-gradient(135deg,#1a2e2e,#1a3a4a)",
  Chess: "linear-gradient(135deg,#1a1a1a,#2a2a2a)",
  Cooking: "linear-gradient(135deg,#2e1a0a,#4a2a0a)",
};

function formatEventDate(d: string | Date) {
  const dt = typeof d === "string" ? new Date(d) : d;
  const isToday = new Date().toDateString() === dt.toDateString();
  const isTomorrow = new Date(Date.now() + 86400000).toDateString() === dt.toDateString();
  const day = isToday ? "TODAY" : isTomorrow ? "TMR" : dt.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase();
  const date = dt.getDate();
  const month = dt.toLocaleDateString("en-IN", { month: "short" }).toUpperCase();
  const time = dt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  return { day, date, month, time };
}

interface UpcomingEvent {
  id: string;
  clubId: string;
  title: string;
  startsAt: string;
  coverImageUrl: string | null;
  maxCapacity: number | null;
  rsvpCount: number;
  ticketPrice: number | null;
  locationText: string | null;
}

interface ClubWithEvents extends Club {
  recentJoins?: number;
  upcomingEvents: UpcomingEvent[];
  joinStatus: string | null;
}

interface ClubsPage {
  clubs: ClubWithEvents[];
  total: number;
  page: number;
  limit: number;
}

function ProposeClubModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ clubName: "", category: "", vibe: "casual", shortDesc: "", city: "Tirupati", schedule: "", motivation: "" });
  const [submitted, setSubmitted] = useState(false);
  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cityNames: string[] = cityData?.map(c => c.name) ?? [...CITIES];

  const mutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/club-proposals", form),
    onSuccess: () => { setSubmitted(true); queryClient.invalidateQueries({ queryKey: ["/api/club-proposals/mine"] }); },
    onError: (err: any) => { toast({ title: "Error", description: err?.message || "Failed to submit proposal", variant: "destructive" }); },
  });

  const set = (key: string, val: string) => setForm(prev => ({ ...prev, [key]: val }));

  if (submitted) {
    return (
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-4 px-4 pb-20 sm:p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
        <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl p-6 text-center space-y-4" style={{ background: "var(--cream)" }}>
          <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto" style={{ background: "rgba(22,163,74,0.12)" }}>
            <CheckCircle2 className="w-7 h-7 text-green-600" />
          </div>
          <h2 className="font-display text-xl font-bold text-foreground">Proposal Submitted!</h2>
          <p className="text-sm" style={{ color: "var(--muted-warm)" }}>We'll review and get back to you soon.</p>
          <button onClick={onClose} className="w-full py-3 rounded-xl text-sm font-bold text-black" style={{ background: "var(--terra)" }} data-testid="button-proposal-done">Got it!</button>
        </div>
      </div>
    );
  }

  const canGoNext = step === 1 ? form.clubName.length >= 3 && !!form.category && !!form.shortDesc : !!form.schedule && !!form.motivation;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center pt-4 px-4 pb-20 sm:p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col max-h-[calc(100dvh-6rem)] sm:max-h-[85vh]" style={{ background: "var(--cream)" }}>
        <div className="flex items-center justify-between p-4 border-b shrink-0" style={{ borderColor: "var(--warm-border)" }}>
          <h2 className="font-display text-lg font-bold text-foreground">Start Your Own Tribe</h2>
          <button onClick={onClose} className="p-1 rounded-lg" data-testid="button-close-proposal"><X className="w-5 h-5" style={{ color: "var(--muted-warm)" }} /></button>
        </div>
        <div className="flex gap-1 px-4 pt-3 shrink-0">
          <div className="h-1 flex-1 rounded-full" style={{ background: "var(--terra)" }} />
          <div className="h-1 flex-1 rounded-full" style={{ background: step >= 2 ? "var(--terra)" : "var(--warm-border)" }} />
        </div>
        <div className="p-4 space-y-4 flex-1 overflow-y-auto">
          {step === 1 ? (
            <>
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "var(--muted-warm)" }}>Club Name</label>
                <input value={form.clubName} onChange={e => set("clubName", e.target.value)} placeholder="e.g. Tirupati Trail Runners" className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", color: "#FAFAFA" }} data-testid="input-proposal-name" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "var(--muted-warm)" }}>Category</label>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => (
                    <button key={cat} onClick={() => set("category", cat)} className="px-3 py-2 rounded-xl text-xs font-semibold" style={form.category === cat ? { background: "var(--terra)", color: "#000" } : { background: "var(--warm-white)", color: "var(--muted-warm)", border: "1.5px solid var(--warm-border)" }} data-testid={`proposal-cat-${cat.toLowerCase()}`}>
                      {CATEGORY_EMOJI[cat]} {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "var(--muted-warm)" }}>Vibe</label>
                <div className="flex gap-2">
                  {["casual", "competitive"].map(v => (
                    <button key={v} onClick={() => set("vibe", v)} className="flex-1 px-3 py-2.5 rounded-xl text-xs font-semibold capitalize" style={form.vibe === v ? { background: "var(--terra)", color: "#000" } : { background: "var(--warm-white)", color: "var(--muted-warm)", border: "1.5px solid var(--warm-border)" }} data-testid={`proposal-vibe-${v}`}>
                      {v === "casual" ? "😌 Casual" : "🔥 Competitive"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "var(--muted-warm)" }}>Short Description</label>
                <textarea value={form.shortDesc} onChange={e => set("shortDesc", e.target.value)} placeholder="What's this club about?" rows={2} className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none resize-none" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", color: "#FAFAFA" }} data-testid="input-proposal-desc" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "var(--muted-warm)" }}>City</label>
                <select value={form.city} onChange={e => set("city", e.target.value)} className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", color: "#FAFAFA" }} data-testid="select-proposal-city">
                  {cityNames.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "var(--muted-warm)" }}>Intended Schedule</label>
                <input value={form.schedule} onChange={e => set("schedule", e.target.value)} placeholder="e.g. Every Saturday morning 6 AM" className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", color: "#FAFAFA" }} data-testid="input-proposal-schedule" />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider" style={{ color: "var(--muted-warm)" }}>Why do you want to run this club?</label>
                <textarea value={form.motivation} onChange={e => set("motivation", e.target.value)} placeholder="Tell us your passion and experience..." rows={4} className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none resize-none" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)", color: "#FAFAFA" }} data-testid="input-proposal-motivation" />
              </div>
            </>
          )}
        </div>
        <div className="flex gap-3 p-4 border-t shrink-0" style={{ borderColor: "var(--warm-border)" }}>
          {step === 2 && <button onClick={() => setStep(1)} className="flex-1 py-3 rounded-xl text-sm font-semibold" style={{ background: "var(--warm-white)", color: "#FAFAFA", border: "1.5px solid var(--warm-border)" }} data-testid="button-proposal-back">Back</button>}
          {step === 1 ? (
            <button onClick={() => setStep(2)} disabled={!canGoNext} className="flex-1 py-3 rounded-xl text-sm font-bold text-black disabled:opacity-40" style={{ background: "var(--terra)" }} data-testid="button-proposal-next">Next</button>
          ) : (
            <button onClick={() => mutation.mutate()} disabled={!canGoNext || mutation.isPending} className="flex-1 py-3 rounded-xl text-sm font-bold text-black disabled:opacity-40 inline-flex items-center justify-center gap-2" style={{ background: "var(--terra)" }} data-testid="button-proposal-submit">
              {mutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</> : "Submit Proposal"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function JoinButton({ clubId, status, isAuthenticated, onJoin, isPending }: {
  clubId: string;
  status: string | null;
  isAuthenticated: boolean;
  onJoin: () => void;
  isPending: boolean;
}) {
  const [, navigate] = useLocation();

  if (status === "approved") {
    return (
      <div className="px-5 py-1.5 rounded-full text-xs font-bold" style={{ background: "rgba(34,197,94,0.15)", color: "#22c55e" }} data-testid={`badge-joined-${clubId}`}>
        Joined
      </div>
    );
  }
  if (status === "pending") {
    return (
      <div className="px-5 py-1.5 rounded-full text-xs font-bold" style={{ background: "rgba(255,255,255,0.08)", color: "var(--terra)" }} data-testid={`badge-pending-${clubId}`}>
        Pending
      </div>
    );
  }
  return (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); if (!isAuthenticated) { navigate("/login"); return; } onJoin(); }}
      disabled={isPending}
      className="px-5 py-1.5 rounded-full text-xs font-bold disabled:opacity-60 flex items-center gap-1"
      style={{ background: "var(--terra)", color: "#000" }}
      data-testid={`button-join-${clubId}`}
    >
      {isPending && <Loader2 className="w-3 h-3 animate-spin" />}
      Join
    </button>
  );
}

function EventSlide({ event, club }: { event: UpcomingEvent; club: ClubWithEvents }) {
  const { day, date, month, time } = formatEventDate(event.startsAt);
  const spotsLeft = event.maxCapacity ? event.maxCapacity - event.rsvpCount : null;
  const isFull = spotsLeft !== null && spotsLeft <= 0;
  const almostFull = spotsLeft !== null && spotsLeft > 0 && spotsLeft <= 5;
  const bg = CATEGORY_BG[club.category] || "linear-gradient(135deg,#1a1a2e,#2a1a3a)";

  return (
    <Link href={`/event/${event.id}`} className="block px-4" data-testid={`card-event-${event.id}`}>
      <div style={{ borderRadius: 12, overflow: "hidden" }}>
        <div className="relative w-full overflow-hidden" style={{ height: 220 }}>
          {event.coverImageUrl ? (
            <>
              <img src={event.coverImageUrl} alt={event.title} className="w-full h-full object-cover" />
              <div
                className="absolute inset-0"
                style={{ background: "linear-gradient(to top, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.4) 45%, transparent 72%)" }}
              />
              <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 pt-8">
                <p
                  className="text-white font-bold leading-snug line-clamp-2"
                  style={{ fontSize: 18, textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}
                  data-testid={`text-event-overlay-${event.id}`}
                >
                  {event.title}
                </p>
              </div>
            </>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ background: bg }}>
              <span className="text-5xl">{club.emoji}</span>
              <span className="text-white text-base font-bold px-6 text-center leading-snug opacity-90">{event.title}</span>
            </div>
          )}
          {event.ticketPrice !== null && event.ticketPrice > 0 && (
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg text-xs font-bold" style={{ background: "var(--terra)", color: "#000" }}>
              ₹{event.ticketPrice}
            </div>
          )}
        </div>

        <div
          className="flex items-start gap-3 px-4 py-3"
          style={{ background: "var(--warm-white)" }}
        >
          <div
            className="flex-shrink-0 flex flex-col items-center justify-center rounded-lg text-center"
            style={{ width: 52, minHeight: 60, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", padding: "6px 4px" }}
          >
            <span className="text-[9px] font-bold tracking-wider" style={{ color: "var(--muted-warm)" }}>{day}</span>
            <span className="text-xl font-black leading-none mt-0.5" style={{ color: "#FAFAFA" }}>{date}</span>
            <span className="text-[9px] font-bold tracking-wide mt-0.5" style={{ color: "var(--muted-warm)" }}>{month}</span>
          </div>

          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-foreground leading-snug line-clamp-2" data-testid={`text-event-title-${event.id}`}>{event.title}</p>
            <div className="flex items-center gap-1 mt-1">
              <span className="text-[11px]" style={{ color: "var(--muted-warm)" }}>{time}</span>
              {event.locationText && (
                <>
                  <span style={{ color: "var(--warm-border)" }}>·</span>
                  <MapPin className="w-3 h-3 flex-shrink-0" style={{ color: "var(--muted-warm)" }} />
                  <span className="text-[11px] truncate" style={{ color: "var(--muted-warm)" }}>{event.locationText}</span>
                </>
              )}
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <span className="text-[11px] font-medium" style={{ color: "var(--muted-warm)" }}>
                {event.rsvpCount > 0 ? `${event.rsvpCount} Joining` : "Be the first to join"}
              </span>
              {isFull ? (
                <span className="text-[11px] font-bold" style={{ color: "#ef4444" }}>Spots full</span>
              ) : almostFull ? (
                <span className="text-[11px] font-bold" style={{ color: "#f59e0b" }}>Spots left: {spotsLeft}</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

function ClubBlock({
  club,
  isAuthenticated,
}: {
  club: ClubWithEvents;
  isAuthenticated: boolean;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [localStatus, setLocalStatus] = useState<string | null | undefined>(undefined);
  const [activeSlide, setActiveSlide] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const joinMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/join", { clubId: club.id }),
    onSuccess: () => {
      setLocalStatus("pending");
      toast({ title: "Request sent!", description: "Your join request has been sent." });
      queryClient.invalidateQueries({ queryKey: ["/api/clubs-with-activity"] });
    },
    onError: (err: any) => {
      toast({ title: "Could not join", description: err?.message || "Failed to send join request", variant: "destructive" });
    },
  });

  const status = localStatus !== undefined ? localStatus : club.joinStatus;
  const hasEvents = club.upcomingEvents && club.upcomingEvents.length > 0;

  function handleScroll() {
    if (!scrollRef.current) return;
    const { scrollLeft, clientWidth } = scrollRef.current;
    setActiveSlide(Math.round(scrollLeft / clientWidth));
  }

  return (
    <div data-testid={`card-club-${club.id}`}>
      <Link href={`/club/${club.id}`} className="flex items-center gap-3 pt-3 pb-5 px-4">
        <div
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 text-xl select-none"
          style={{ background: "var(--terra-pale)" }}
          data-testid={`emoji-club-${club.id}`}
        >
          {club.emoji}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-sm text-foreground leading-tight" data-testid={`text-club-name-${club.id}`}>{club.name}</span>
            <div className="flex items-center gap-1">
              <Star className="w-3 h-3 fill-current" style={{ color: "#f59e0b" }} />
              <span className="text-xs font-bold" style={{ color: "#f59e0b" }}>4.9</span>
              <span className="text-xs" style={{ color: "var(--muted-warm)" }}>
                ({club.memberCount >= 1000 ? `${(club.memberCount / 1000).toFixed(1)}k` : club.memberCount})
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-xs" style={{ color: "var(--muted-warm)" }} data-testid={`badge-category-${club.id}`}>
              {CATEGORY_EMOJI[club.category]} {club.category}
            </span>
          </div>
        </div>

        <div className="flex-shrink-0" onClick={e => e.preventDefault()}>
          <JoinButton
            clubId={club.id}
            status={status ?? null}
            isAuthenticated={isAuthenticated}
            onJoin={() => joinMutation.mutate()}
            isPending={joinMutation.isPending}
          />
        </div>
      </Link>

      {hasEvents && (
        <div className="relative" style={{ marginTop: 2 }}>
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex overflow-x-auto scrollbar-hide"
            style={{ scrollSnapType: "x mandatory", gap: 0 }}
          >
            {club.upcomingEvents.map((ev) => (
              <div key={ev.id} className="flex-shrink-0 w-full" style={{ scrollSnapAlign: "start" }}>
                <EventSlide event={ev} club={club} />
              </div>
            ))}
          </div>
          {club.upcomingEvents.length > 1 && (
            <div className="flex justify-center gap-1.5 mt-2">
              {club.upcomingEvents.map((_, i) => (
                <div
                  key={i}
                  className="rounded-full transition-all"
                  style={{
                    width: i === activeSlide ? 16 : 6,
                    height: 6,
                    background: i === activeSlide ? "var(--terra)" : "rgba(255,255,255,0.2)",
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NoEventClubRow({ club, isAuthenticated }: { club: ClubWithEvents; isAuthenticated: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [localStatus, setLocalStatus] = useState<string | null | undefined>(undefined);

  const joinMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/join", { clubId: club.id }),
    onSuccess: () => {
      setLocalStatus("pending");
      toast({ title: "Request sent!", description: "Your join request has been sent." });
      queryClient.invalidateQueries({ queryKey: ["/api/clubs-with-activity"] });
    },
    onError: (err: any) => {
      toast({ title: "Could not join", description: err?.message || "Failed to send join request", variant: "destructive" });
    },
  });

  const status = localStatus !== undefined ? localStatus : club.joinStatus;
  const bg = CATEGORY_BG[club.category] || "linear-gradient(135deg,#1a1a2e,#2a1a3a)";

  return (
    <div className="flex items-center gap-3 py-4 px-4" data-testid={`card-club-${club.id}`}>
      <Link href={`/club/${club.id}`} className="flex-shrink-0">
        <div
          className="rounded-2xl flex items-center justify-center text-3xl select-none"
          style={{ width: 80, height: 80, background: bg, flexShrink: 0 }}
          data-testid={`emoji-club-${club.id}`}
        >
          {club.emoji}
        </div>
      </Link>

      <Link href={`/club/${club.id}`} className="flex-1 min-w-0 py-1">
        <div className="text-[11px] font-semibold mb-0.5" style={{ color: "var(--muted-warm)" }}>
          {CATEGORY_EMOJI[club.category]} {club.category}
        </div>
        <p className="font-bold text-sm text-foreground leading-snug" data-testid={`text-club-name-${club.id}`}>{club.name}</p>
        <div className="flex items-center gap-1.5 mt-1">
          <Star className="w-3 h-3 fill-current" style={{ color: "#f59e0b" }} />
          <span className="text-xs font-bold" style={{ color: "#f59e0b" }}>5.0</span>
          <span className="text-xs" style={{ color: "var(--muted-warm)" }}>
            ({club.memberCount >= 1000 ? `${(club.memberCount / 1000).toFixed(1)}k` : club.memberCount})
          </span>
        </div>
        {club.location && (
          <p className="text-[11px] mt-1 line-clamp-2 leading-snug" style={{ color: "var(--muted-warm)" }}>{club.location}, {club.city}</p>
        )}
      </Link>

      <div className="flex-shrink-0 pl-2" onClick={e => e.preventDefault()}>
        <JoinButton
          clubId={club.id}
          status={status ?? null}
          isAuthenticated={isAuthenticated}
          onJoin={() => joinMutation.mutate()}
          isPending={joinMutation.isPending}
        />
      </div>
    </div>
  );
}

export default function Explore() {
  const { isAuthenticated } = useAuth();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [activeCity, setActiveCity] = useState("All Cities");
  const [activeTimeOfDay, setActiveTimeOfDay] = useState("all");
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [page, setPage] = useState(1);
  const [allClubs, setAllClubs] = useState<ClubWithEvents[]>([]);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cityNames: string[] = cityData?.map(c => c.name) ?? [...CITIES];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const buildParams = (p: number) => {
    const qp = new URLSearchParams();
    if (search) qp.set("search", search);
    if (activeCategory !== "All") qp.set("category", activeCategory);
    if (activeCity !== "All Cities") qp.set("city", activeCity);
    if (activeTimeOfDay !== "all") qp.set("timeOfDay", activeTimeOfDay);
    qp.set("page", String(p));
    qp.set("limit", String(PAGE_SIZE));
    return qp;
  };

  const { data, isLoading, isFetching } = useQuery<ClubsPage>({
    queryKey: ["/api/clubs-with-activity", search, activeCategory, activeCity, activeTimeOfDay, page],
    queryFn: async () => {
      const res = await fetch(`/api/clubs-with-activity?${buildParams(page).toString()}`);
      if (!res.ok) throw new Error("Failed to fetch clubs");
      return res.json();
    },
    placeholderData: (prev) => prev,
  });

  const handleFilterChange = useCallback((fn: () => void) => { fn(); setPage(1); setAllClubs([]); }, []);

  const currentPageClubs = data?.clubs ?? [];
  const total = data?.total ?? 0;
  const clubs = page === 1
    ? currentPageClubs
    : [...allClubs, ...currentPageClubs.filter(c => !allClubs.find(a => a.id === c.id))];
  const hasMore = clubs.length < total;

  function loadMore() { setAllClubs(clubs); setPage(p => p + 1); }

  const activeClubs = clubs.filter(c => c.isActive !== false);
  const clubsWithEvents = activeClubs.filter(c => c.upcomingEvents && c.upcomingEvents.length > 0);
  const clubsNoEvents = activeClubs.filter(c => !c.upcomingEvents || c.upcomingEvents.length === 0);

  return (
    <div className="min-h-screen bg-background" style={{ paddingBottom: "calc(6rem + env(safe-area-inset-bottom))" }}>
      {/* ── sticky header ── */}
      <div
        className="sticky top-0 z-40 max-w-lg mx-auto px-4"
        style={{
          background: "rgba(9,9,11,0.94)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          paddingTop: "calc(1.25rem + env(safe-area-inset-top, 0px))",
          paddingBottom: "0.75rem",
          boxShadow: scrolled ? "0 1px 0 rgba(255,255,255,0.07)" : "none",
          transition: "box-shadow 0.2s ease",
        }}
      >
        {/* title row — search icon toggles inline expand */}
        <div className="flex items-center justify-between mb-3.5">
          {searchOpen ? (
            /* expanded search input */
            <div className="relative flex-1 mr-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: "var(--terra)" }} />
              <input
                ref={searchInputRef}
                autoFocus
                type="text"
                placeholder="Search tribes..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); setAllClubs([]); }}
                className="w-full pl-9 pr-8 text-sm focus:outline-none placeholder:opacity-40"
                style={{
                  height: 40,
                  borderRadius: 10,
                  background: "var(--warm-white)",
                  border: "1.5px solid var(--terra)",
                  color: "#FAFAFA",
                }}
                data-testid="input-explore-search"
              />
              {search && (
                <button
                  onClick={() => { setSearch(""); setPage(1); setAllClubs([]); }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2"
                  data-testid="button-clear-search"
                >
                  <X className="w-3.5 h-3.5" style={{ color: "var(--muted-warm)" }} />
                </button>
              )}
            </div>
          ) : (
            <div>
              <h1 className="font-display text-[28px] font-black leading-tight tracking-tight" data-testid="text-explore-title">
                <span style={{ color: "#FAFAFA" }}>Discover </span>
                <span style={{ color: "var(--terra)" }}>Clubs</span>
              </h1>
              <p className="text-[11px] font-medium mt-0.5" style={{ color: "var(--muted-warm)", letterSpacing: "0.04em" }}>
                your city · your people
              </p>
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {/* search icon / close toggle */}
            <button
              onClick={() => {
                if (searchOpen) {
                  setSearchOpen(false);
                  setSearch("");
                  setPage(1);
                  setAllClubs([]);
                } else {
                  setSearchOpen(true);
                  setTimeout(() => searchInputRef.current?.focus(), 50);
                }
              }}
              className="w-9 h-9 flex items-center justify-center rounded-xl transition-all"
              style={{
                background: searchOpen ? "var(--terra-pale)" : "var(--warm-white)",
                border: searchOpen ? "1.5px solid var(--terra)" : "1.5px solid var(--warm-border)",
              }}
              data-testid="button-toggle-search"
            >
              {searchOpen
                ? <X className="w-4 h-4" style={{ color: "var(--terra)" }} />
                : <Search className="w-4 h-4" style={{ color: "#FAFAFA" }} />
              }
            </button>
            <NotificationBell />
          </div>
        </div>

        {/* category + city chips in one horizontal scroll row */}
        <div className="relative" data-testid="filter-categories">
          <div className="flex gap-2 overflow-x-auto pb-2.5 scrollbar-hide">

            {/* city pill (first, sticky-ish feel) */}
            <div className="flex-shrink-0 relative">
              <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none" style={{ color: activeCity !== "All Cities" ? "var(--terra)" : "var(--muted-warm)" }} />
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none" style={{ color: "var(--muted-warm)" }} />
              <select
                value={activeCity}
                onChange={(e) => handleFilterChange(() => setActiveCity(e.target.value))}
                className="pl-7 pr-6 py-2 text-xs font-semibold focus:outline-none appearance-none cursor-pointer"
                style={{
                  borderRadius: 999,
                  background: activeCity !== "All Cities" ? "var(--terra-pale)" : "var(--warm-white)",
                  border: activeCity !== "All Cities" ? "1.5px solid var(--terra)" : "1.5px solid var(--warm-border)",
                  color: activeCity !== "All Cities" ? "var(--terra)" : "var(--muted-warm)",
                }}
                data-testid="select-explore-city"
              >
                <option value="All Cities">All Cities</option>
                {cityNames.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {/* divider */}
            <div className="flex-shrink-0 w-px self-stretch my-1" style={{ background: "var(--warm-border)" }} />

            {/* category chips */}
            {ALL_CATEGORIES.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => handleFilterChange(() => setActiveCategory(cat))}
                  className="flex-shrink-0 flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition-all"
                  style={active
                    ? { borderRadius: 999, background: "var(--terra)", color: "#000" }
                    : { borderRadius: 999, background: "var(--warm-white)", color: "var(--muted-warm)", border: "1.5px solid var(--warm-border)" }
                  }
                  data-testid={`filter-cat-${cat.toLowerCase()}`}
                >
                  {cat !== "All" && <span>{CATEGORY_EMOJI[cat]}</span>}
                  {cat}
                </button>
              );
            })}
          </div>
          <div className="absolute right-0 top-0 bottom-2.5 w-10 bg-gradient-to-l from-background to-transparent pointer-events-none" />
        </div>
      </div>

      <div className="max-w-lg mx-auto pt-2">
        {isLoading ? (
          <div className="flex flex-col gap-0 px-4">
            {[1, 2, 3].map((i) => (
              <div key={i}>
                <div className="h-20 animate-pulse rounded-xl mb-3" style={{ background: "var(--warm-white)" }} data-testid={`skeleton-club-${i}`} />
                <div className="h-64 animate-pulse rounded-xl mb-3" style={{ background: "var(--warm-white)" }} />
                <div className="h-px w-full my-4" style={{ background: "var(--warm-border)", borderStyle: "dashed" }} />
              </div>
            ))}
          </div>
        ) : activeClubs.length === 0 ? (
          <div className="text-center py-16 px-6">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "var(--terra-pale)" }}>
              <Search className="w-7 h-7" style={{ color: "var(--terra)" }} />
            </div>
            <h3 className="font-display text-lg font-bold mb-2" style={{ color: "#FAFAFA" }} data-testid="text-no-clubs">No clubs found</h3>
            <p className="text-sm mb-4" style={{ color: "var(--muted-warm)" }}>Try different filters or search terms</p>
            <div className="flex flex-col items-center gap-3">
              <button onClick={() => { setSearch(""); setActiveCategory("All"); setActiveCity("All Cities"); setActiveTimeOfDay("all"); setPage(1); setAllClubs([]); }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold" style={{ background: "var(--terra-pale)", color: "var(--terra)" }} data-testid="button-clear-filters">
                Clear All Filters
              </button>
              {isAuthenticated && (
                <button onClick={() => setShowProposalModal(true)} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-black" style={{ background: "var(--terra)" }} data-testid="button-propose-empty-state">
                  <PlusCircle className="w-4 h-4" /> Start Your Own Tribe
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {clubsWithEvents.length > 0 && (
              <div className="mb-2">
                <div className="flex items-center gap-3 px-4 mb-4">
                  <h2 className="font-display text-base font-bold" style={{ color: "#FAFAFA" }}>Explore</h2>
                  <div className="flex-1 h-px" style={{ background: "var(--warm-border)" }} />
                </div>
                {clubsWithEvents.map((club, idx) => (
                  <div key={club.id}>
                    {idx > 0 && (
                      <div className="my-4 mx-4 border-t" style={{ borderStyle: "dashed", borderColor: "rgba(255,255,255,0.1)" }} />
                    )}
                    <ClubBlock club={club} isAuthenticated={isAuthenticated} />
                  </div>
                ))}
              </div>
            )}

            {clubsNoEvents.length > 0 && (
              <div className="mt-6 px-4">
                <h2 className="font-display text-base font-bold mb-1" style={{ color: "#FAFAFA" }}>Clubs With No Upcoming Meetups</h2>
                <p className="text-xs mb-4 leading-relaxed" style={{ color: "var(--muted-warm)" }}>
                  These clubs haven't scheduled their next meet-up yet. Join them to stay updated.
                </p>
                {clubsNoEvents.map((club, idx) => (
                  <div key={club.id}>
                    {idx > 0 && (
                      <div className="border-t" style={{ borderStyle: "dashed", borderColor: "rgba(255,255,255,0.1)" }} />
                    )}
                    <NoEventClubRow club={club} isAuthenticated={isAuthenticated} />
                  </div>
                ))}
              </div>
            )}

            {hasMore && (
              <div className="px-4 mt-4">
                <button
                  onClick={loadMore}
                  disabled={isFetching}
                  className="w-full py-3.5 rounded-xl text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: "var(--warm-white)", color: "var(--terra)", border: "1.5px solid var(--terra)" }}
                  data-testid="button-load-more-clubs"
                >
                  {isFetching ? <><Loader2 className="w-4 h-4 animate-spin" />Loading...</> : `Load more (${total - clubs.length} left)`}
                </button>
              </div>
            )}

            {isAuthenticated && (
              <div className="px-4 mt-4">
                <button onClick={() => setShowProposalModal(true)} className="w-full text-left" data-testid="card-propose-club">
                  <div className="rounded-2xl p-6 text-center space-y-3" style={{ background: "var(--terra-pale)", border: "1.5px dashed rgba(255,255,255,0.2)" }}>
                    <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto" style={{ background: "rgba(255,255,255,0.08)" }}>
                      <PlusCircle className="w-6 h-6" style={{ color: "var(--terra)" }} />
                    </div>
                    <h3 className="font-display text-base font-bold" style={{ color: "var(--terra)" }}>Don't see your hobby?</h3>
                    <p className="text-xs" style={{ color: "var(--muted-warm)" }}>Start your own tribe — we'll help you launch!</p>
                    <span className="inline-block text-sm font-semibold" style={{ color: "var(--terra)" }}>Start Your Own Tribe →</span>
                  </div>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {showProposalModal && <ProposeClubModal onClose={() => setShowProposalModal(false)} />}
    </div>
  );
}
