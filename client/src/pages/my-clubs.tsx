import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import type { Club } from "@shared/schema";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  Check,
  User,
  ChevronRight,
} from "lucide-react";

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
}

export default function MyClubs() {
  const { user } = useAuth();

  const { data: clubs = [], isLoading: loadingClubs } = useQuery<Club[]>({
    queryKey: ["/api/user/clubs"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/user/clubs");
      return res.json();
    },
    enabled: !!user,
  });

  const { data: rsvps = [], isLoading: loadingRsvps } = useQuery<UserRsvp[]>({
    queryKey: ["/api/user/events", user?.id],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/user/events");
      return res.json();
    },
    enabled: !!user,
  });

  const isLoading = loadingClubs || loadingRsvps;

  const now = new Date();
  const upcomingRsvps = rsvps
    .filter((r) => r.status === "going" && new Date(r.eventStartsAt) > now)
    .sort((a, b) => new Date(a.eventStartsAt).getTime() - new Date(b.eventStartsAt).getTime());

  return (
    <div className="min-h-screen bg-background">
      <div
        className="max-w-2xl mx-auto px-4 py-8 space-y-8 overflow-x-hidden"
        style={{ paddingBottom: "calc(6rem + env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.history.back()}
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
            data-testid="button-back-my-clubs"
          >
            <ArrowLeft className="w-4 h-4 text-foreground" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground" data-testid="text-my-clubs-heading">
              Joined Clubs
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">Communities you're a part of</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="glass-card rounded-2xl p-4 h-20 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            <section data-testid="section-my-clubs-list">
              <div className="flex items-center gap-2 mb-4">
                <Users className="w-4 h-4" style={{ color: "var(--terra)" }} />
                <h2 className="font-display text-lg font-bold text-foreground" data-testid="text-clubs-section-heading">
                  Clubs ({clubs.length})
                </h2>
              </div>

              {clubs.length === 0 ? (
                <div className="glass-card rounded-2xl p-10 text-center" data-testid="text-no-clubs-empty">
                  <div className="text-5xl mb-3">🏕️</div>
                  <h3 className="text-lg font-semibold mb-1 text-foreground">No clubs yet</h3>
                  <p className="text-sm mb-5" style={{ color: "var(--muted-warm)" }}>
                    Find a hobby community and join your first club.
                  </p>
                  <Link
                    href="/explore"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-black"
                    style={{ background: "var(--terra)" }}
                    data-testid="link-explore-clubs"
                  >
                    Explore Clubs
                  </Link>
                </div>
              ) : (
                <div className="space-y-3" data-testid="list-my-clubs">
                  {clubs.map((club) => (
                    <Link
                      key={club.id}
                      href={`/club/${club.id}`}
                      className="flex items-center gap-4 p-4 glass-card rounded-2xl"
                      data-testid={`card-my-club-${club.id}`}
                    >
                      <div className="text-3xl shrink-0">{club.emoji}</div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm text-foreground" data-testid={`text-my-club-name-${club.id}`}>
                          {club.name}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {club.category} &middot; {club.memberCount} members
                        </div>
                        <div className="flex items-center gap-1 text-xs mt-0.5" style={{ color: "var(--green-accent)" }}>
                          <CheckCircle2 className="w-3 h-3" /> Member
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section data-testid="section-upcoming-events">
              <div className="flex items-center gap-2 mb-4">
                <Calendar className="w-4 h-4" style={{ color: "var(--terra)" }} />
                <h2 className="font-display text-lg font-bold text-foreground" data-testid="text-events-section-heading">
                  Upcoming Events ({upcomingRsvps.length})
                </h2>
              </div>

              {upcomingRsvps.length === 0 ? (
                <div className="glass-card rounded-2xl p-8 text-center" data-testid="text-no-upcoming-events">
                  <div className="text-4xl mb-3">📅</div>
                  <h3 className="text-base font-semibold mb-1 text-foreground">No upcoming events</h3>
                  <p className="text-sm mb-4" style={{ color: "var(--muted-warm)" }}>
                    Browse events from your clubs and sign up to join in.
                  </p>
                  <Link
                    href="/events"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold text-black"
                    style={{ background: "var(--terra)" }}
                    data-testid="link-browse-events"
                  >
                    Browse Events
                  </Link>
                </div>
              ) : (
                <div className="space-y-3" data-testid="list-upcoming-rsvps">
                  {upcomingRsvps.map((rsvp) => (
                    <MiniEventCard key={rsvp.id} rsvp={rsvp} />
                  ))}
                </div>
              )}
            </section>

            <Link href="/profile" data-testid="link-profile-settings">
              <div
                className="glass-card rounded-2xl p-4 flex items-center gap-4 cursor-pointer"
                data-testid="card-profile-settings"
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: "var(--terra-pale)" }}
                >
                  <User className="w-5 h-5" style={{ color: "var(--terra)" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display text-sm font-bold" style={{ color: "var(--terra)" }}>Profile &amp; Settings</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Edit your name, bio, and preferences</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              </div>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

function MiniEventCard({ rsvp }: { rsvp: UserRsvp }) {
  const d = new Date(rsvp.eventStartsAt);

  return (
    <div className="glass-card rounded-2xl overflow-hidden" data-testid={`card-upcoming-event-${rsvp.eventId}`}>
      <div className="flex items-center gap-4 p-4">
        <div className="text-2xl shrink-0">{rsvp.clubEmoji}</div>
        <div className="flex-1 min-w-0">
          <Link href={`/event/${rsvp.eventId}`}>
            <div className="font-semibold text-sm text-foreground hover:underline" data-testid={`text-event-title-${rsvp.eventId}`}>
              {rsvp.eventTitle}
            </div>
          </Link>
          <div className="text-xs text-muted-foreground mt-0.5">{rsvp.clubName}</div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} &middot;{" "}
              {d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {rsvp.eventLocation}
            </span>
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-1.5">
          <span className="text-xs font-semibold flex items-center gap-1" style={{ color: "var(--green-accent)" }}>
            <Check className="w-3 h-3" /> Going
          </span>
        </div>
      </div>

    </div>
  );
}
