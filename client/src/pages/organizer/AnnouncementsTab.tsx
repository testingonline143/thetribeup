import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Megaphone, Pin, Bell, Trash2, Loader2, Send } from "lucide-react";
import type { ClubAnnouncement } from "@shared/schema";

const BODY_MAX = 500;

export default function AnnouncementsTab({ clubId }: { clubId: string }) {
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [isPinned, setIsPinned] = useState(false);
  const [notifyMembers, setNotifyMembers] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: announcements = [], isLoading } = useQuery<ClubAnnouncement[]>({
    queryKey: ["/api/organizer/clubs", clubId, "announcements"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/clubs/${clubId}/announcements`);
      return res.json();
    },
  });

  const postMutation = useMutation({
    mutationFn: async (data: { title: string; body: string; isPinned: boolean; notifyMembers: boolean }) => {
      const res = await apiRequest("POST", `/api/organizer/clubs/${clubId}/announcements`, data);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Announcement posted!" });
      setTitle("");
      setBody("");
      setIsPinned(false);
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/clubs", clubId, "announcements"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clubs", clubId, "announcements"] });
    },
    onError: () => toast({ title: "Failed to post", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/organizer/clubs/${clubId}/announcements/${id}`, {});
    },
    onSuccess: () => {
      setDeletingId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/clubs", clubId, "announcements"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clubs", clubId, "announcements"] });
    },
    onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
  });

  const canPost = title.trim().length > 0 && body.trim().length > 0 && body.length <= BODY_MAX;
  const bodyOver = body.length > BODY_MAX;

  return (
    <div className="space-y-5" data-testid="section-announcements-manager">
      {/* Compose card */}
      <div className="rounded-[18px] p-5 space-y-4" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}>
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: "var(--terra-pale)" }}>
            <Megaphone className="w-4 h-4" style={{ color: "var(--terra)" }} />
          </div>
          <h3 className="font-display text-base font-bold text-foreground">New Announcement</h3>
        </div>

        <div className="space-y-3">
          <div>
            <input
              type="text"
              placeholder="Title — e.g. Trek is confirmed for Sunday!"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30 font-semibold"
              data-testid="input-announcement-title"
            />
          </div>

          <div className="relative">
            <textarea
              placeholder="Write your message to all members..."
              value={body}
              onChange={e => setBody(e.target.value)}
              rows={4}
              className={`w-full px-4 py-3 rounded-xl border-[1.5px] bg-[var(--cream)] text-sm focus:outline-none focus:ring-2 resize-none leading-relaxed ${bodyOver ? "border-destructive focus:ring-destructive/30" : "border-[var(--warm-border)] focus:ring-[var(--terra)]/30"}`}
              data-testid="input-announcement-body"
            />
            <div className={`absolute bottom-2.5 right-3 text-[11px] font-medium ${bodyOver ? "text-destructive" : body.length > BODY_MAX * 0.8 ? "text-amber-500" : "text-muted-foreground"}`}>
              {body.length}/{BODY_MAX}
            </div>
          </div>
        </div>

        {/* Toggles */}
        <div className="flex flex-col gap-3 pt-1">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-sm text-foreground flex items-center gap-2">
              <Pin className="w-3.5 h-3.5 text-muted-foreground" />
              Pin to club page
            </span>
            <div
              onClick={() => setIsPinned(!isPinned)}
              className={`w-10 h-6 rounded-full transition-all relative shrink-0 ${isPinned ? "" : "bg-[var(--warm-border)]"}`}
              style={isPinned ? { background: "var(--terra)" } : {}}
              data-testid="toggle-pin-announcement"
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${isPinned ? "left-5" : "left-1"}`} />
            </div>
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className="text-sm text-foreground flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 text-muted-foreground" />
              Notify all members
            </span>
            <div
              onClick={() => setNotifyMembers(!notifyMembers)}
              className={`w-10 h-6 rounded-full transition-all relative shrink-0 ${notifyMembers ? "" : "bg-[var(--warm-border)]"}`}
              style={notifyMembers ? { background: "var(--terra)" } : {}}
              data-testid="toggle-notify-members"
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${notifyMembers ? "left-5" : "left-1"}`} />
            </div>
          </label>
        </div>

        <button
          onClick={() => postMutation.mutate({ title, body, isPinned, notifyMembers })}
          disabled={postMutation.isPending || !canPost}
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold text-white disabled:opacity-50 transition-all"
          style={{ background: "var(--terra)" }}
          data-testid="button-post-announcement"
        >
          {postMutation.isPending ? (
            <><Loader2 className="w-4 h-4 animate-spin" />Posting…</>
          ) : (
            <><Send className="w-4 h-4" />Post Announcement</>
          )}
        </button>
      </div>

      {/* Past announcements */}
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2].map(i => (
            <div key={i} className="h-20 rounded-2xl animate-pulse" style={{ background: "var(--warm-border)" }} />
          ))}
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-[18px] p-6 text-center space-y-2" style={{ background: "var(--warm-white)", border: "1.5px dashed var(--warm-border)" }} data-testid="text-no-announcements">
          <Megaphone className="w-8 h-8 mx-auto text-muted-foreground/40" />
          <p className="text-sm font-medium text-muted-foreground">No announcements yet</p>
          <p className="text-xs text-muted-foreground/70">Your posts will appear here for members to read</p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">Past Announcements</div>
          {announcements.map(ann => (
            <div
              key={ann.id}
              className="p-4 rounded-[18px]"
              style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
              data-testid={`card-announcement-${ann.id}`}
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display font-bold text-sm text-foreground" data-testid={`text-ann-title-${ann.id}`}>{ann.title}</span>
                    {ann.isPinned && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md" style={{ background: "var(--terra-pale)", color: "var(--terra)" }}>
                        <Pin className="w-2.5 h-2.5" />Pinned
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-3" data-testid={`text-ann-body-${ann.id}`}>{ann.body}</p>
                  <div className="text-[10px] text-muted-foreground/60 mt-1.5">
                    {ann.createdAt ? new Date(ann.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}
                  </div>
                </div>

                <div className="shrink-0">
                  {deletingId === ann.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => deleteMutation.mutate(ann.id)}
                        disabled={deleteMutation.isPending}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-destructive text-white disabled:opacity-50"
                        data-testid={`button-confirm-delete-${ann.id}`}
                      >
                        {deleteMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Delete"}
                      </button>
                      <button
                        onClick={() => setDeletingId(null)}
                        className="text-[11px] font-medium px-2 py-1 rounded-md text-muted-foreground"
                        style={{ background: "var(--cream)" }}
                        data-testid={`button-cancel-delete-${ann.id}`}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeletingId(ann.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-destructive shrink-0"
                      style={{ background: "rgba(239,68,68,0.08)" }}
                      data-testid={`button-delete-announcement-${ann.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
