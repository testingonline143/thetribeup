import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { ImageUpload } from "@/components/image-upload";
import { Calendar, MapPin, Users, Check, Copy, Loader2, Pencil, Clock, AlertTriangle, Link2, Zap, Download, Repeat, Ban, ChevronDown, ChevronUp, RefreshCw, ClipboardList, Trash2, Plus, FileText, ToggleLeft, ToggleRight, Ticket, IndianRupee, Bell, Send } from "lucide-react";
import { SiWhatsapp } from "react-icons/si";
import type { Event, EventFormQuestion, EventTicketType } from "@shared/schema";

function shareEventOnWhatsApp(event: Event) {
  const url = `${window.location.origin}/event/${event.id}`;
  const date = new Date(event.startsAt);
  const dateStr = date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
  const timeStr = date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const text = `📣 *${event.title}* is happening!\n\n📅 ${dateStr} · ${timeStr}\n📍 ${event.locationText}\n\nSecure your spot now:\n${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
}

type AttendanceRow = { userId: string; userName: string | null; status: string; phone: string | null; ticketTypeName: string | null; paymentStatus: string | null };
type AttendanceReport = { attendees: AttendanceRow[]; goingCount: number; waitlistCount: number };

function RecurringEventGroup({ group, clubId, onDuplicate, onExtend, extendPending }: { group: { key: string; rule: string; label: string; events: (Event & { rsvpCount: number })[] }; clubId: string; onDuplicate: (event: Event & { rsvpCount: number }) => void; onExtend: (event: Event & { rsvpCount: number }) => void; extendPending: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const now = new Date();
  const allPast = group.events.every(e => new Date(e.startsAt) < now && !e.isCancelled);
  const anyActive = group.events.some(e => new Date(e.startsAt) >= now && !e.isCancelled);
  const seedEvent = group.events[group.events.length - 1];
  return (
    <div className="bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] overflow-hidden" style={{ borderRadius: 18 }} data-testid={`recurring-group-${group.key}`}>
      <button onClick={() => setExpanded(!expanded)} className="w-full flex items-center gap-3 p-4 text-left" data-testid={`button-toggle-group-${group.key}`}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: 'var(--terra-pale)' }}><Repeat className="w-4 h-4 text-[var(--terra)]" /></div>
        <div className="flex-1 min-w-0">
          <span className="font-semibold text-sm text-foreground block truncate">{group.label}</span>
          {allPast && <span className="text-[11px] text-muted-foreground">All instances completed</span>}
          {anyActive && <span className="text-[11px] text-[var(--terra)]">Series active</span>}
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />}
      </button>
      {allPast && (
        <div className="px-4 pb-4 pt-0">
          <button onClick={() => onExtend(seedEvent)} disabled={extendPending} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold border-[1.5px] border-dashed border-[rgba(255,255,255,0.2)] text-[var(--terra)] disabled:opacity-50" style={{ background: 'var(--terra-pale)' }} data-testid={`button-extend-series-${group.key}`}>
            {extendPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {extendPending ? "Scheduling..." : "Schedule next 4 instances"}
          </button>
        </div>
      )}
      {expanded && <div className="border-t border-[var(--warm-border)] space-y-0">{group.events.map((event) => <EventCard key={event.id} event={event} clubId={clubId} onDuplicate={onDuplicate} />)}</div>}
    </div>
  );
}

function EventTodayBanner({ event }: { event: Event & { rsvpCount: number } }) {
  const d = new Date(event.startsAt);
  const { toast } = useToast();
  return (
    <div className="relative overflow-hidden p-5" style={{ borderRadius: 18, background: "linear-gradient(135deg, #18181B 0%, #1a103a 100%)" }} data-testid={`banner-event-today-${event.id}`}>
      <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--terra)] text-black text-[10px] font-bold uppercase tracking-wider"><Zap className="w-3 h-3" />Today</div>
      <div className="mb-4">
        <h3 className="font-display text-lg font-bold text-white pr-16" data-testid={`text-today-event-title-${event.id}`}>{event.title}</h3>
        <div className="flex items-center gap-3 text-xs text-white/60 mt-2 flex-wrap">
          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span>
          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{event.locationText}</span>
          <span className="flex items-center gap-1"><Users className="w-3 h-3" />{event.rsvpCount}/{event.maxCapacity} sign-ups</span>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={() => shareEventOnWhatsApp(event)} className="flex items-center justify-center gap-1.5 px-4 rounded-xl py-3.5 text-sm font-semibold" style={{ background: 'rgba(37,211,102,0.2)', color: '#25D366', border: '1px solid rgba(37,211,102,0.4)' }} data-testid={`button-today-whatsapp-share-${event.id}`}><SiWhatsapp className="w-4 h-4" /> Share on WhatsApp</button>
      </div>
    </div>
  );
}

function EventTicketEditor({ event }: { event: Event & { rsvpCount: number } }) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editDesc, setEditDesc] = useState("");

  const { data: tickets = [], refetch } = useQuery<EventTicketType[]>({
    queryKey: ["/api/events", event.id, "tickets"],
    queryFn: async () => {
      const res = await fetch(`/api/events/${event.id}/tickets`);
      return res.json();
    },
  });

  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/organizer/events/${event.id}/tickets`, {
        name: newName.trim(),
        price: parseInt(newPrice) || 0,
        description: newDesc.trim() || undefined,
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.message || "Failed"); }
      return res.json();
    },
    onSuccess: () => { refetch(); setNewName(""); setNewPrice(""); setNewDesc(""); },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async (ticketId: number) => {
      const res = await apiRequest("PATCH", `/api/organizer/events/${event.id}/tickets/${ticketId}`, {
        name: editName.trim(),
        price: parseInt(editPrice) || 0,
        description: editDesc.trim() || undefined,
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.message || "Failed to update"); }
      return res.json();
    },
    onSuccess: () => { refetch(); setEditingId(null); },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (ticketId: number) => {
      const res = await apiRequest("DELETE", `/api/organizer/events/${event.id}/tickets/${ticketId}`);
      if (!res.ok) throw new Error("Failed to delete");
      return res.json();
    },
    onSuccess: () => refetch(),
    onError: () => toast({ title: "Failed to delete ticket type", variant: "destructive" }),
  });

  const startEdit = (t: EventTicketType) => {
    setEditingId(t.id);
    setEditName(t.name);
    setEditPrice(String(t.price));
    setEditDesc(t.description ?? "");
  };

  const minPrice = tickets.length > 0 ? Math.min(...tickets.map(t => t.price)) : null;

  return (
    <div className="mt-4" data-testid={`section-ticket-editor-${event.id}`}>
      <button
        onClick={() => setExpanded(p => !p)}
        className="w-full rounded-2xl px-4 py-3 flex items-center gap-3 text-left transition-all active:scale-[0.99]"
        style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
        data-testid={`button-toggle-ticket-editor-${event.id}`}
      >
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "var(--terra-pale)" }}>
          <Ticket className="w-4.5 h-4.5" style={{ color: "var(--terra)" }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground leading-tight">Ticket Types</p>
          <p className="text-[11px] mt-0.5" style={{ color: "var(--muted-warm)" }}>
            {tickets.length === 0
              ? "Free event · add paid tickets"
              : `${tickets.length} type${tickets.length > 1 ? "s" : ""} · from ₹${minPrice}`}
          </p>
        </div>
        {tickets.length === 0 ? (
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0" style={{ background: "rgba(255,255,255,0.1)", color: "var(--muted-warm)", border: "1px solid var(--warm-border)" }}>FREE</span>
        ) : (
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0" style={{ background: "var(--terra-pale)", color: "var(--terra)" }}>{tickets.length}</span>
        )}
        {expanded ? <ChevronUp className="w-4 h-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />}
      </button>

      {expanded && (
        <div className="mt-2 space-y-2 px-1">
          {tickets.length === 0 ? (
            <div className="text-center py-5 rounded-2xl" style={{ background: "var(--cream)", border: "1.5px dashed var(--warm-border)" }} data-testid={`empty-tickets-${event.id}`}>
              <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2" style={{ background: "var(--terra-pale)" }}>
                <Ticket className="w-5 h-5" style={{ color: "var(--terra)" }} />
              </div>
              <p className="text-sm font-semibold text-foreground">Event is free to join</p>
              <p className="text-[11px] mt-0.5" style={{ color: "var(--muted-warm)" }}>Add ticket types below to charge for entry</p>
            </div>
          ) : (
            <div className="rounded-2xl overflow-hidden" style={{ border: "1.5px solid var(--warm-border)" }}>
              {tickets.map((t) => (
                <div key={t.id} style={{ background: "var(--warm-white)", borderBottom: "1px solid var(--warm-border)" }} className="last:border-b-0" data-testid={`ticket-row-${t.id}`}>
                  {editingId === t.id ? (
                    <div className="px-4 py-3 space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--terra)" }}>Editing ticket</p>
                      <div className="flex gap-2">
                        <input value={editName} onChange={e => setEditName(e.target.value)} placeholder="Ticket name"
                          className="flex-[2] px-3 py-2 rounded-xl text-xs border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)]"
                          data-testid={`input-edit-ticket-name-${t.id}`} />
                        <div className="relative flex-1">
                          <IndianRupee className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                          <input value={editPrice} onChange={e => setEditPrice(e.target.value)} type="number" min="0" placeholder="0"
                            className="w-full pl-6 pr-2 py-2 rounded-xl text-xs border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)]"
                            data-testid={`input-edit-ticket-price-${t.id}`} />
                        </div>
                      </div>
                      <input value={editDesc} onChange={e => setEditDesc(e.target.value)} placeholder="Description (optional)"
                        className="w-full px-3 py-2 rounded-xl text-xs border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)]"
                        data-testid={`input-edit-ticket-desc-${t.id}`} />
                      <div className="flex gap-2">
                        <button onClick={() => { if (editName.trim()) updateMutation.mutate(t.id); }} disabled={!editName.trim() || updateMutation.isPending}
                          className="flex-1 py-2 rounded-xl text-xs font-bold text-black disabled:opacity-50 flex items-center justify-center gap-1"
                          style={{ background: "var(--terra)" }} data-testid={`button-save-ticket-${t.id}`}>
                          {updateMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : "Save changes"}
                        </button>
                        <button onClick={() => setEditingId(null)}
                          className="px-4 py-2 rounded-xl text-xs font-medium text-muted-foreground"
                          style={{ background: "var(--cream)", border: "1px solid var(--warm-border)" }}
                          data-testid={`button-cancel-edit-ticket-${t.id}`}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-foreground">{t.name}</p>
                        {t.description && <p className="text-[11px] mt-0.5 truncate" style={{ color: "var(--muted-warm)" }}>{t.description}</p>}
                      </div>
                      <span className="text-sm font-bold shrink-0" style={{ color: "var(--terra)" }}>₹{t.price}</span>
                      <button onClick={() => startEdit(t)} className="shrink-0 p-1.5 rounded-lg text-muted-foreground/60 hover:text-[var(--terra)] transition-colors" data-testid={`button-edit-ticket-${t.id}`}>
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => deleteMutation.mutate(t.id)} disabled={deleteMutation.isPending}
                        className="shrink-0 p-1.5 rounded-lg text-muted-foreground/60 hover:text-destructive transition-colors" data-testid={`button-delete-ticket-${t.id}`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl p-4 space-y-3" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}>
            <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "var(--terra)" }}>Add Ticket Type</p>
            <div className="flex gap-2">
              <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Name (e.g. Single Pass)"
                className="flex-[2] px-3 py-2.5 rounded-xl text-sm border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)]"
                data-testid={`input-ticket-name-${event.id}`} />
              <div className="relative flex-1">
                <IndianRupee className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input value={newPrice} onChange={e => setNewPrice(e.target.value)} placeholder="0" type="number" min="0"
                  className="w-full pl-7 pr-2 py-2.5 rounded-xl text-sm border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)]"
                  data-testid={`input-ticket-price-${event.id}`} />
              </div>
            </div>
            <input value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="Description (optional)"
              className="w-full px-3 py-2.5 rounded-xl text-sm border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)]"
              data-testid={`input-ticket-desc-${event.id}`} />
            <button onClick={() => { if (newName.trim()) addMutation.mutate(); }} disabled={!newName.trim() || addMutation.isPending}
              className="w-full py-2.5 rounded-xl text-sm font-bold text-black disabled:opacity-50 flex items-center justify-center gap-2"
              style={{ background: "var(--terra)" }} data-testid={`button-add-ticket-${event.id}`}>
              {addMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" />Add Ticket Type</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const COMMON_QUESTIONS = [
  "What is your phone number?",
  "What is your email address?",
  "What is your gender?",
  "What is your name?",
];

type FormResponseRow = { userId: string; userName: string | null; answers: { question: string; answer: string }[] };

function EventSurveyFormEditor({ event }: { event: Event & { rsvpCount: number } }) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [customQuestion, setCustomQuestion] = useState("");
  const [showResponses, setShowResponses] = useState(false);

  const { data: formData, refetch: refetchForm } = useQuery<{ formMandatory: boolean; questions: EventFormQuestion[] }>({
    queryKey: ["/api/events", event.id, "form"],
    queryFn: async () => {
      const res = await fetch(`/api/events/${event.id}/form`);
      return res.json();
    },
  });

  const { data: responses = [], isLoading: responsesLoading } = useQuery<FormResponseRow[]>({
    queryKey: ["/api/organizer/events", event.id, "form-responses"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/organizer/events/${event.id}/form-responses`);
      return res.json();
    },
    enabled: showResponses,
  });

  const toggleMandatoryMutation = useMutation({
    mutationFn: async (mandatory: boolean) => {
      const res = await apiRequest("PATCH", `/api/organizer/events/${event.id}/form/mandatory`, { mandatory });
      return res.json();
    },
    onSuccess: () => refetchForm(),
    onError: () => toast({ title: "Failed to update setting", variant: "destructive" }),
  });

  const addQuestionMutation = useMutation({
    mutationFn: async (question: string) => {
      const res = await apiRequest("POST", `/api/organizer/events/${event.id}/form/questions`, { question });
      return res.json();
    },
    onSuccess: () => { refetchForm(); setCustomQuestion(""); },
    onError: () => toast({ title: "Failed to add question", variant: "destructive" }),
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: async (questionId: string) => {
      const res = await apiRequest("DELETE", `/api/organizer/events/${event.id}/form/questions/${questionId}`);
      return res.json();
    },
    onSuccess: () => refetchForm(),
    onError: () => toast({ title: "Failed to delete question", variant: "destructive" }),
  });

  const questions = formData?.questions ?? [];
  const isMandatory = formData?.formMandatory ?? false;
  const existingText = new Set(questions.map(q => q.question));

  return (
    <div className="mt-4" data-testid={`section-survey-form-${event.id}`}>
      <button
        onClick={() => setExpanded(p => !p)}
        className="w-full rounded-2xl px-4 py-3 flex items-center gap-3 text-left transition-all active:scale-[0.99]"
        style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
        data-testid={`button-toggle-survey-form-${event.id}`}
      >
        <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(99,102,241,0.12)" }}>
          <ClipboardList className="w-4.5 h-4.5" style={{ color: "#818cf8" }} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground leading-tight">Survey Form</p>
          <p className="text-[11px] mt-0.5" style={{ color: "var(--muted-warm)" }}>
            {questions.length === 0
              ? "Collect info from attendees"
              : `${questions.length} question${questions.length > 1 ? "s" : ""} · ${isMandatory ? "required" : "optional"}`}
          </p>
        </div>
        {questions.length > 0 && (
          <span className="text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0" style={{ background: "rgba(99,102,241,0.12)", color: "#818cf8" }}>
            {questions.length} Q
          </span>
        )}
        {isMandatory && questions.length > 0 && (
          <span className="text-[10px] font-bold px-2 py-1 rounded-full shrink-0" style={{ background: "var(--terra-pale)", color: "var(--terra)" }}>Required</span>
        )}
        {expanded ? <ChevronUp className="w-4 h-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />}
      </button>

      {expanded && <div className="mt-2 space-y-2 px-1">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-semibold" style={{ color: "var(--muted-warm)" }}>Require form before RSVP?</p>
          <button
            onClick={() => toggleMandatoryMutation.mutate(!isMandatory)}
            disabled={toggleMandatoryMutation.isPending}
            className="flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl transition-all"
            style={{ background: isMandatory ? "var(--terra-pale)" : "var(--cream)", color: isMandatory ? "var(--terra)" : "var(--muted-warm)", border: "1px solid var(--warm-border)" }}
            data-testid={`toggle-form-mandatory-${event.id}`}
          >
            {isMandatory ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
            {isMandatory ? "Mandatory" : "Optional"}
          </button>
        </div>

      {questions.length === 0 ? (
        <div className="text-center py-6 rounded-2xl" style={{ background: "var(--cream)", border: "1.5px dashed var(--warm-border)" }} data-testid={`empty-form-${event.id}`}>
          <div className="w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2" style={{ background: "rgba(99,102,241,0.12)" }}>
            <FileText className="w-5 h-5" style={{ color: "#818cf8" }} />
          </div>
          <p className="text-sm font-semibold text-foreground">No questions yet</p>
          <p className="text-[11px] mt-0.5" style={{ color: "var(--muted-warm)" }}>Ask attendees for their name, phone, or anything else</p>
        </div>
      ) : (
        <div className="rounded-2xl overflow-hidden" style={{ border: "1.5px solid var(--warm-border)" }}>
          {questions.map((q, idx) => (
            <div key={q.id} className="flex items-center gap-3 px-4 py-3" style={{ background: "var(--warm-white)", borderBottom: idx < questions.length - 1 ? "1px solid var(--warm-border)" : "none" }} data-testid={`question-row-${q.id}`}>
              <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0" style={{ background: "rgba(99,102,241,0.12)", color: "#818cf8" }}>{idx + 1}</span>
              <span className="flex-1 text-sm text-foreground">{q.question}</span>
              <button
                onClick={() => deleteQuestionMutation.mutate(q.id)}
                disabled={deleteQuestionMutation.isPending}
                className="shrink-0 p-1.5 rounded-lg text-muted-foreground/50 hover:text-destructive transition-colors"
                data-testid={`button-delete-question-${q.id}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl p-4 space-y-3" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}>
        <p className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "#818cf8" }}>Quick Add Questions</p>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_QUESTIONS.filter(q => !existingText.has(q)).map((q) => (
            <button
              key={q}
              onClick={() => addQuestionMutation.mutate(q)}
              disabled={addQuestionMutation.isPending}
              className="flex items-center gap-1 text-[11px] font-medium px-3 py-1.5 rounded-xl border transition-all"
              style={{ background: "var(--cream)", borderColor: "var(--warm-border)", color: "var(--muted-warm)" }}
              data-testid={`button-quick-add-${q.replace(/\s+/g, "-").toLowerCase()}-${event.id}`}
            >
              <Plus className="w-3 h-3" />{q}
            </button>
          ))}
          {COMMON_QUESTIONS.every(q => existingText.has(q)) && (
            <p className="text-[11px]" style={{ color: "var(--muted-warm)" }}>All common questions added</p>
          )}
        </div>
        <div className="flex gap-2">
          <input
            value={customQuestion}
            onChange={e => setCustomQuestion(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && customQuestion.trim()) addQuestionMutation.mutate(customQuestion.trim()); }}
            placeholder="Write a custom question..."
            className="flex-1 px-3 py-2.5 rounded-xl text-sm border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[#818cf8]"
            data-testid={`input-custom-question-${event.id}`}
          />
          <button
            onClick={() => { if (customQuestion.trim()) addQuestionMutation.mutate(customQuestion.trim()); }}
            disabled={!customQuestion.trim() || addQuestionMutation.isPending}
            className="px-4 py-2.5 rounded-xl text-sm font-bold text-black disabled:opacity-50 flex items-center justify-center"
            style={{ background: "var(--terra)" }}
            data-testid={`button-add-custom-question-${event.id}`}
          >
            {addQuestionMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add"}
          </button>
        </div>
      </div>

      {questions.length > 0 && (
        <button
          onClick={() => setShowResponses(p => !p)}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all"
          style={{ background: showResponses ? "rgba(99,102,241,0.12)" : "var(--cream)", color: "#818cf8", border: "1.5px solid rgba(99,102,241,0.2)" }}
          data-testid={`button-view-form-responses-${event.id}`}
        >
          <ClipboardList className="w-4 h-4" />
          {showResponses ? "Hide Responses" : `View Responses${responses.length > 0 ? ` (${responses.length})` : ""}`}
        </button>
      )}

      {showResponses && (
        <div className="rounded-2xl overflow-hidden" style={{ border: "1.5px solid var(--warm-border)" }} data-testid={`section-form-responses-${event.id}`}>
          {responsesLoading ? (
            <div className="flex items-center justify-center py-6"><Loader2 className="w-5 h-5 animate-spin" style={{ color: "#818cf8" }} /></div>
          ) : responses.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted-foreground" data-testid={`text-no-responses-${event.id}`}>No responses yet</div>
          ) : (
            <div className="divide-y divide-[var(--warm-border)]">
              {responses.map((resp, i) => (
                <div key={resp.userId} className="px-4 py-3" style={{ background: "var(--warm-white)" }} data-testid={`response-row-${event.id}-${i}`}>
                  <div className="text-sm font-bold text-foreground mb-2">{resp.userName || "Anonymous"}</div>
                  <div className="space-y-1.5">
                    {resp.answers.map((a, j) => (
                      <div key={j} className="text-[11px]">
                        <span className="text-muted-foreground">{a.question}: </span>
                        <span className="font-semibold text-foreground">{a.answer}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      </div>}
    </div>
  );
}

const TICKET_COLORS = [
  { bg: "rgba(99,102,241,0.13)", text: "#818cf8", border: "rgba(99,102,241,0.25)" },
  { bg: "rgba(16,185,129,0.13)", text: "#34d399", border: "rgba(16,185,129,0.25)" },
  { bg: "rgba(245,158,11,0.13)", text: "#fbbf24", border: "rgba(245,158,11,0.25)" },
  { bg: "rgba(239,68,68,0.13)", text: "#f87171", border: "rgba(239,68,68,0.25)" },
  { bg: "rgba(168,85,247,0.13)", text: "#c084fc", border: "rgba(168,85,247,0.25)" },
];

function getTicketColor(name: string | null, allNames: string[]) {
  if (!name) return { bg: "var(--cream)", text: "var(--muted-warm)", border: "var(--warm-border)" };
  const idx = allNames.indexOf(name);
  return TICKET_COLORS[idx % TICKET_COLORS.length];
}

function EventCard({ event, clubId, onDuplicate }: { event: Event & { rsvpCount: number }; clubId: string; onDuplicate: (event: Event & { rsvpCount: number }) => void }) {
  const [showAttendees, setShowAttendees] = useState(false);
  const [filterTicket, setFilterTicket] = useState<string | null>(null);
  const [expandedAttendee, setExpandedAttendee] = useState<string | null>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [reminderText, setReminderText] = useState("");
  const [reminderSent, setReminderSent] = useState(false);
  const { toast } = useToast();

  const reminderMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/organizer/clubs/${clubId}/events/${event.id}/remind`, {
        message: reminderText.trim() || undefined,
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed to send reminder"); }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/clubs", clubId, "announcements"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clubs", clubId, "announcements"] });
      toast({ title: "Reminder sent!", description: "All members have been notified." });
      setShowReminderForm(false);
      setReminderText("");
      setReminderSent(true);
      setTimeout(() => setReminderSent(false), 10000);
    },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  const [editTitle, setEditTitle] = useState(event.title);
  const [editDescription, setEditDescription] = useState(event.description || "");
  const [editStartsAt, setEditStartsAt] = useState(() => {
    const d = new Date(event.startsAt);
    const p = (n: number) => n.toString().padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  });
  const [editLocationText, setEditLocationText] = useState(event.locationText);
  const [editMaxCapacity, setEditMaxCapacity] = useState(String(event.maxCapacity));
  const [editCoverImageUrl, setEditCoverImageUrl] = useState<string | null>(event.coverImageUrl ?? null);
  const [editError, setEditError] = useState("");
  const d = new Date(event.startsAt);
  const isPast = d < new Date();
  const isCancelled = event.isCancelled;
  const defaultReminderText = `Reminder: ${event.title} is happening on ${d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} at ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}, ${event.locationText}. See you there! 🎉`;

  const { data: reportData, isLoading: reportLoading } = useQuery<AttendanceReport>({
    queryKey: ["/api/organizer/events", event.id, "attendance"],
    queryFn: async () => { const res = await apiRequest("GET", `/api/organizer/events/${event.id}/attendance`); return res.json(); },
    enabled: showAttendees,
  });

  const { data: formResponsesData = [] } = useQuery<FormResponseRow[]>({
    queryKey: ["/api/organizer/events", event.id, "form-responses"],
    queryFn: async () => { const res = await apiRequest("GET", `/api/organizer/events/${event.id}/form-responses`); return res.json(); },
    enabled: showAttendees,
  });

  const formResponseMap = Object.fromEntries(formResponsesData.map(r => [r.userId, r.answers]));
  const allTicketNames = Array.from(new Set((reportData?.attendees ?? []).map(a => a.ticketTypeName ?? "Free"))).filter(Boolean);
  const filteredAttendees = (reportData?.attendees ?? []).filter(a => !filterTicket || (a.ticketTypeName ?? "Free") === filterTicket);
  const ticketBreakdown = allTicketNames.map(name => ({
    name,
    count: (reportData?.attendees ?? []).filter(a => (a.ticketTypeName ?? "Free") === name).length,
    color: getTicketColor(name, allTicketNames),
  }));

  const editMutation = useMutation({
    mutationFn: async (data: any) => { const res = await apiRequest("PATCH", `/api/clubs/${clubId}/events/${event.id}`, data); return res.json(); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/clubs", clubId, "events"] }); queryClient.invalidateQueries({ queryKey: ["/api/events"] }); setShowEditForm(false); setEditError(""); },
    onError: (err: Error) => setEditError(err.message || "Failed to update event"),
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/organizer/events/${event.id}/cancel`);
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || "Failed to cancel"); }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/clubs", clubId, "events"] }); queryClient.invalidateQueries({ queryKey: ["/api/events"] }); setShowCancelConfirm(false); },
    onError: (e: Error) => toast({ title: e.message, variant: "destructive" }),
  });

  const totalRsvps = (reportData?.goingCount ?? 0) + (reportData?.waitlistCount ?? 0) || event.rsvpCount;

  const handleDownloadCsv = () => {
    if (!reportData) return;
    const rows = reportData.attendees.map(a => [
      `"${a.userName??""}"`,
      `"${a.ticketTypeName ?? "Free"}"`,
      `"${a.phone??""}"`,
      a.status==="going" ? "Going" : "Waitlisted",
    ].join(","));
    const csv = [["Name","Ticket","Phone","Status"].join(","), ...rows].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `${event.title.replace(/\s+/g,"_")}_attendees.csv` }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] p-4 ${isCancelled||isPast?"opacity-50":""}`} style={{ borderRadius: 18 }} data-testid={`event-card-${event.id}`}>
      <div className="flex items-center gap-2 flex-wrap mb-1">
        <span className="font-semibold text-sm text-foreground">{event.title}</span>
        {isCancelled && <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-destructive/15 text-destructive" data-testid={`badge-cancelled-${event.id}`}><Ban className="w-2.5 h-2.5"/>Cancelled</span>}
        {!isCancelled && isPast && <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] rounded-md text-muted-foreground">Past</span>}
        {event.recurrenceRule && <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-md" style={{background:'rgba(255,255,255,0.06)',color:'var(--terra)'}} data-testid={`badge-recurring-${event.id}`}><Repeat className="w-2.5 h-2.5"/>{event.recurrenceRule==="weekly"?"Weekly":event.recurrenceRule==="biweekly"?"Bi-weekly":"Monthly"}</span>}
      </div>

      {showCancelConfirm && (
        <div className="mb-3 p-3 rounded-md bg-destructive/10 border border-destructive/30" data-testid={`confirm-cancel-event-${event.id}`}>
          <div className="flex items-center gap-2 mb-2"><AlertTriangle className="w-4 h-4 text-destructive"/><span className="text-sm font-semibold text-destructive">Cancel this event?</span></div>
          <p className="text-xs text-muted-foreground mb-3">This will mark the event as cancelled.</p>
          <div className="flex gap-2">
            <button onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending} className="flex-1 py-2 rounded-md text-xs font-semibold bg-destructive text-white" data-testid={`button-confirm-cancel-${event.id}`}>{cancelMutation.isPending?"Cancelling...":"Yes, Cancel Event"}</button>
            <button onClick={() => setShowCancelConfirm(false)} className="flex-1 py-2 rounded-md text-xs font-semibold bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] text-muted-foreground" data-testid={`button-dismiss-cancel-${event.id}`}>Keep Event</button>
          </div>
        </div>
      )}

      {showEditForm && (
        <div className="mb-3 p-3 rounded-md bg-[var(--cream)] border-[1.5px] border-[var(--warm-border)] space-y-3" data-testid={`form-edit-event-${event.id}`}>
          <ImageUpload value={editCoverImageUrl} onChange={setEditCoverImageUrl} label="Event Cover Photo" />
          <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Title</label><input value={editTitle} onChange={e=>setEditTitle(e.target.value)} className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--warm-white)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30" data-testid={`input-edit-event-title-${event.id}`}/></div>
          <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Description</label><textarea value={editDescription} onChange={e=>setEditDescription(e.target.value)} rows={2} className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--warm-white)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30 resize-none" data-testid={`input-edit-event-desc-${event.id}`}/></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Date & Time</label><input type="datetime-local" value={editStartsAt} onChange={e=>setEditStartsAt(e.target.value)} className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--warm-white)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30" data-testid={`input-edit-event-datetime-${event.id}`}/></div>
            <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Capacity</label><input type="number" value={editMaxCapacity} onChange={e=>setEditMaxCapacity(e.target.value)} min="2" max="500" className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--warm-white)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30" data-testid={`input-edit-event-capacity-${event.id}`}/></div>
          </div>
          <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Location</label><input value={editLocationText} onChange={e=>setEditLocationText(e.target.value)} className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--warm-white)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30" data-testid={`input-edit-event-location-${event.id}`}/></div>
          {editError && <p className="text-xs text-destructive font-medium text-center" data-testid={`text-edit-event-error-${event.id}`}>{editError}</p>}
          <div className="flex gap-2">
            <button onClick={() => editMutation.mutate({title:editTitle.trim(),description:editDescription.trim(),startsAt:editStartsAt,locationText:editLocationText.trim(),maxCapacity:parseInt(editMaxCapacity)||20,coverImageUrl:editCoverImageUrl})} disabled={editMutation.isPending||!editTitle.trim()||!editStartsAt||!editLocationText.trim()} className="flex-1 bg-[var(--terra)] text-black rounded-md py-2.5 text-sm font-semibold disabled:opacity-50" data-testid={`button-submit-edit-event-${event.id}`}>{editMutation.isPending?"Saving...":"Save Changes"}</button>
            <button onClick={() => {setShowEditForm(false);setEditError("");}} className="px-4 py-2.5 rounded-md text-sm font-semibold bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] text-muted-foreground" data-testid={`button-cancel-edit-event-${event.id}`}>Cancel</button>
          </div>
        </div>
      )}

      {event.description && <p className="text-xs text-muted-foreground mb-2">{event.description}</p>}
      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
        <span className="flex items-center gap-1"><Calendar className="w-3 h-3"/>{d.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short"})} &middot; {d.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}</span>
        <span className="flex items-center gap-1"><MapPin className="w-3 h-3"/>{event.locationText}</span>
        <span className="flex items-center gap-1"><Users className="w-3 h-3"/>{event.rsvpCount}/{event.maxCapacity}</span>
      </div>

      {!isCancelled && !isPast && (
        <div className="mt-3 pt-3 border-t border-[var(--warm-border)]">
          <div className="flex gap-2 mb-2">
            <button onClick={() => shareEventOnWhatsApp(event)} className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold" style={{ background: 'rgba(37,211,102,0.15)', color: '#25D366', border: '1px solid rgba(37,211,102,0.35)' }} data-testid={`button-whatsapp-share-${event.id}`}><SiWhatsapp className="w-4 h-4"/> Share on WhatsApp</button>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button onClick={()=>setShowEditForm(!showEditForm)} className="flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-md bg-[var(--cream)] text-muted-foreground" data-testid={`button-edit-event-${event.id}`}><Pencil className="w-2.5 h-2.5"/>Edit</button>
            <button onClick={()=>onDuplicate(event)} className="flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-md bg-[var(--cream)] text-muted-foreground" data-testid={`button-duplicate-${event.id}`}><Copy className="w-2.5 h-2.5"/>Duplicate</button>
            <button
              disabled={reminderSent || reminderMutation.isPending}
              onClick={() => { if (!showReminderForm) setReminderText(defaultReminderText); setShowReminderForm(p => !p); }}
              className={`flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-md transition-colors ${reminderSent ? "bg-green-100 text-green-700 opacity-70 cursor-default" : "bg-[var(--terra-pale)] text-[var(--terra)]"}`}
              data-testid={`button-send-reminder-${event.id}`}
            >
              {reminderSent ? <Check className="w-2.5 h-2.5"/> : <Bell className="w-2.5 h-2.5"/>}
              {reminderSent ? "Reminder Sent" : "Send Reminder"}
            </button>
            <button onClick={()=>setShowCancelConfirm(true)} className="flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-md bg-[var(--cream)] text-destructive/70" data-testid={`button-cancel-event-${event.id}`}><Ban className="w-2.5 h-2.5"/>Cancel</button>
          </div>
          {showReminderForm && (
            <div className="mt-3 p-3 rounded-xl bg-[var(--cream)] border border-[var(--warm-border)] space-y-2.5" data-testid={`section-reminder-form-${event.id}`}>
              <p className="text-[11px] font-semibold text-foreground flex items-center gap-1.5"><Bell className="w-3 h-3 text-[var(--terra)]"/>Reminder message (sent to all members)</p>
              <textarea
                rows={4}
                value={reminderText}
                onChange={e => setReminderText(e.target.value)}
                className="w-full rounded-lg bg-[var(--warm-white)] border border-[var(--warm-border)] px-3 py-2 text-xs text-foreground resize-none focus:outline-none focus:ring-1 focus:ring-[var(--terra)]"
                data-testid={`textarea-reminder-${event.id}`}
              />
              <p className="text-[10px] text-muted-foreground">Edit the message above before sending — all members will be notified.</p>
              <div className="flex gap-2">
                <button
                  disabled={reminderMutation.isPending}
                  onClick={() => reminderMutation.mutate()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold bg-[var(--terra)] text-black disabled:opacity-50"
                  data-testid={`button-confirm-reminder-${event.id}`}
                >
                  {reminderMutation.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin"/> : <Send className="w-3.5 h-3.5"/>}
                  {reminderMutation.isPending ? "Sending…" : "Send to All Members"}
                </button>
                <button
                  onClick={() => setShowReminderForm(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground bg-[var(--warm-white)] border border-[var(--warm-border)]"
                  data-testid={`button-cancel-reminder-${event.id}`}
                >Cancel</button>
              </div>
            </div>
          )}
        </div>
      )}

      {isPast && !isCancelled && (
        <div className="mt-2 pt-2 border-t border-[var(--warm-border)]">
          <button onClick={()=>onDuplicate(event)} className="flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-md bg-[var(--cream)] text-muted-foreground" data-testid={`button-duplicate-${event.id}`}><Copy className="w-2.5 h-2.5"/>Duplicate</button>
        </div>
      )}

      {isCancelled && <div className="mt-3 pt-3 border-t border-[var(--warm-border)]"><button onClick={()=>onDuplicate(event)} className="flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-md bg-[var(--cream)] text-muted-foreground" data-testid={`button-duplicate-${event.id}`}><Copy className="w-2.5 h-2.5"/>Duplicate</button></div>}

      {!isCancelled && <EventTicketEditor event={event} />}
      {!isCancelled && <EventSurveyFormEditor event={event} />}

      {!isCancelled && (
        <div className="mt-4">
          <button
            onClick={() => setShowAttendees(p => !p)}
            className="w-full rounded-2xl px-4 py-3 flex items-center gap-3 text-left transition-all active:scale-[0.99]"
            style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
            data-testid={`button-toggle-attendees-${event.id}`}
          >
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{ background: "rgba(16,185,129,0.12)" }}>
              <Users className="w-4.5 h-4.5" style={{ color: "#34d399" }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground leading-tight">Attendees</p>
              <p className="text-[11px] mt-0.5" style={{ color: "var(--muted-warm)" }}>
                {event.rsvpCount === 0 ? "No sign-ups yet" : `${event.rsvpCount} signed up`}
              </p>
            </div>
            <span className="text-2xl font-black shrink-0 tabular-nums" style={{ color: event.rsvpCount > 0 ? "#34d399" : "var(--muted-warm)" }}>
              {event.rsvpCount}
            </span>
            {showAttendees ? <ChevronUp className="w-4 h-4 shrink-0 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 shrink-0 text-muted-foreground" />}
          </button>

          {showAttendees && (
            <div className="mt-2 space-y-2 px-1" data-testid={`list-attendees-${event.id}`}>
              {reportLoading ? (
                <div className="flex items-center justify-center py-10">
                  <Loader2 className="w-5 h-5 animate-spin" style={{ color: "#34d399" }} />
                </div>
              ) : (reportData?.attendees.length ?? 0) === 0 ? (
                <div className="text-center py-8 rounded-2xl" style={{ background: "var(--cream)", border: "1.5px dashed var(--warm-border)" }} data-testid={`text-no-attendees-${event.id}`}>
                  <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3" style={{ background: "rgba(16,185,129,0.12)" }}>
                    <Users className="w-6 h-6" style={{ color: "#34d399" }} />
                  </div>
                  <p className="text-sm font-semibold text-foreground">No sign-ups yet</p>
                  <p className="text-[11px] mt-1" style={{ color: "var(--muted-warm)" }}>Share the event to get people to join</p>
                </div>
              ) : (
                <>
                  {/* Going / Waitlist summary */}
                  <div className="flex gap-2">
                    <div className="flex-1 rounded-xl px-3 py-2.5 text-center" style={{ background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.2)" }}>
                      <p className="text-xl font-black" style={{ color: "#34d399" }}>{reportData!.goingCount}</p>
                      <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "#34d399" }}>Going</p>
                    </div>
                    {reportData!.waitlistCount > 0 && (
                      <div className="flex-1 rounded-xl px-3 py-2.5 text-center" style={{ background: "var(--terra-pale)", border: "1px solid rgba(255,255,255,0.1)" }}>
                        <p className="text-xl font-black" style={{ color: "var(--terra)" }}>{reportData!.waitlistCount}</p>
                        <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--terra)" }}>Waitlist</p>
                      </div>
                    )}
                  </div>

                  {/* Ticket breakdown — only shown if multiple ticket types */}
                  {ticketBreakdown.length > 1 && (
                    <div className="rounded-2xl p-3 space-y-2" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}>
                      <p className="text-[10px] font-bold uppercase tracking-widest px-1" style={{ color: "var(--muted-warm)" }}>Tickets Sold</p>
                      <div className="flex flex-wrap gap-2">
                        {ticketBreakdown.map(t => (
                          <div key={t.name} className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: t.color.bg, border: `1px solid ${t.color.border}` }}>
                            <Ticket className="w-3.5 h-3.5 shrink-0" style={{ color: t.color.text }} />
                            <div>
                              <p className="text-xs font-bold" style={{ color: t.color.text }}>{t.count} sold</p>
                              <p className="text-[10px] font-medium" style={{ color: t.color.text, opacity: 0.75 }}>{t.name}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Filter chips — only shown if multiple ticket types */}
                  {allTicketNames.length > 1 && (
                    <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                      <button
                        onClick={() => { setFilterTicket(null); setExpandedAttendee(null); }}
                        className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all"
                        style={!filterTicket ? { background: "var(--terra)", color: "black" } : { background: "var(--cream)", border: "1px solid var(--warm-border)", color: "var(--muted-warm)" }}
                        data-testid={`filter-all-${event.id}`}
                      >All ({reportData!.attendees.length})</button>
                      {allTicketNames.map(name => {
                        const c = getTicketColor(name, allTicketNames);
                        const count = reportData!.attendees.filter(a => (a.ticketTypeName ?? "Free") === name).length;
                        const active = filterTicket === name;
                        return (
                          <button key={name}
                            onClick={() => { setFilterTicket(active ? null : name); setExpandedAttendee(null); }}
                            className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all"
                            style={active ? { background: c.text, color: "black" } : { background: c.bg, border: `1px solid ${c.border}`, color: c.text }}
                            data-testid={`filter-ticket-${name}-${event.id}`}
                          >{name} ({count})</button>
                        );
                      })}
                    </div>
                  )}

                  {/* Attendee list — unified with form answers */}
                  <div className="rounded-2xl overflow-hidden" style={{ border: "1.5px solid var(--warm-border)" }} data-testid={`report-table-${event.id}`}>
                    {filteredAttendees.length === 0 ? (
                      <p className="text-center py-6 text-sm text-muted-foreground">No attendees for this filter</p>
                    ) : filteredAttendees.map((a, i) => {
                      const tColor = getTicketColor(a.ticketTypeName, allTicketNames);
                      const answers = formResponseMap[a.userId] ?? [];
                      const isExpanded = expandedAttendee === a.userId;
                      return (
                        <div key={a.userId} style={{ background: "var(--warm-white)", borderBottom: i < filteredAttendees.length - 1 ? "1px solid var(--warm-border)" : "none" }} data-testid={`attendee-row-${event.id}-${i}`}>
                          <button
                            className="w-full flex items-center gap-3 px-4 py-3 text-left"
                            onClick={() => setExpandedAttendee(isExpanded ? null : a.userId)}
                          >
                            {/* Avatar colored by ticket type */}
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-black shrink-0" style={{ background: tColor.bg, color: tColor.text }}>
                              {(a.userName || "?")[0].toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0 text-left">
                              <p className="text-sm font-semibold text-foreground truncate" data-testid={`text-attendee-name-${event.id}-${i}`}>{a.userName || "—"}</p>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                {a.phone && <span className="text-[10px]" style={{ color: "var(--muted-warm)" }} data-testid={`text-attendee-phone-${event.id}-${i}`}>{a.phone}</span>}
                                {a.phone && answers.length > 0 && <span className="text-[10px]" style={{ color: "var(--warm-border)" }}>·</span>}
                                {answers.length > 0 && <span className="text-[10px]" style={{ color: "#818cf8" }}>{answers.length} form answer{answers.length > 1 ? "s" : ""}</span>}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {/* Ticket type badge */}
                              <span className="text-[10px] px-2 py-1 rounded-lg font-semibold" style={{ background: tColor.bg, color: tColor.text, border: `1px solid ${tColor.border}` }} data-testid={`text-attendee-ticket-${event.id}-${i}`}>
                                {a.ticketTypeName || "Free"}
                              </span>
                              {/* Status badge */}
                              <span className="text-[10px] px-2 py-1 rounded-lg font-bold" style={a.status === "going" ? { background: "rgba(16,185,129,0.15)", color: "#34d399" } : { background: "var(--terra-pale)", color: "var(--terra)" }} data-testid={`text-attendee-status-${event.id}-${i}`}>
                                {a.status === "going" ? "✓" : "W"}
                              </span>
                              {/* Expand chevron — only if has form answers */}
                              {answers.length > 0 && (
                                <ChevronDown className="w-3.5 h-3.5 text-muted-foreground/60 transition-transform shrink-0" style={{ transform: isExpanded ? "rotate(180deg)" : undefined }} />
                              )}
                            </div>
                          </button>

                          {/* Inline form answers — expanded */}
                          {isExpanded && answers.length > 0 && (
                            <div className="mx-4 mb-3 rounded-xl overflow-hidden" style={{ background: "rgba(99,102,241,0.07)", border: "1px solid rgba(99,102,241,0.18)" }}>
                              <div className="px-3 py-2 border-b" style={{ borderColor: "rgba(99,102,241,0.15)" }}>
                                <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#818cf8" }}>Form Responses</p>
                              </div>
                              <div className="divide-y" style={{ borderColor: "rgba(99,102,241,0.1)" }}>
                                {answers.map((ans, j) => (
                                  <div key={j} className="px-3 py-2">
                                    <p className="text-[10px] font-semibold" style={{ color: "var(--muted-warm)" }}>{ans.question}</p>
                                    <p className="text-sm font-semibold text-foreground mt-0.5">{ans.answer}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Download CSV */}
                  <button
                    onClick={handleDownloadCsv}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold"
                    style={{ background: "var(--cream)", border: "1.5px solid var(--warm-border)", color: "var(--muted-warm)" }}
                    data-testid={`button-download-csv-${event.id}`}
                  >
                    <Download className="w-4 h-4" />Download CSV
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function EventsTab({ clubId, autoOpenCreate, onAutoOpenConsumed }: { clubId: string; autoOpenCreate?: boolean; onAutoOpenConsumed?: () => void }) {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [locationText, setLocationText] = useState("");
  const [maxCapacity, setMaxCapacity] = useState("20");
  const [recurrenceRule, setRecurrenceRule] = useState("none");
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [createError, setCreateError] = useState("");
  const [duplicatingFrom, setDuplicatingFrom] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const { data: events = [], isLoading } = useQuery<(Event & { rsvpCount: number })[]>({
    queryKey: ["/api/clubs", clubId, "events"],
    queryFn: async () => { const res = await fetch(`/api/clubs/${clubId}/events`); if (!res.ok) return []; return res.json(); },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => { const res = await apiRequest("POST", `/api/clubs/${clubId}/events`, data); return res.json(); },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["/api/clubs", clubId, "events"] }); queryClient.invalidateQueries({ queryKey: ["/api/events"] }); resetForm(); setShowCreate(false); },
    onError: (err: Error) => setCreateError(err.message || "Failed to create event"),
  });

  const { toast } = useToast();

  const extendMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const res = await apiRequest("POST", `/api/clubs/${clubId}/events/${eventId}/extend-series`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/clubs", clubId, "events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      toast({ title: `Series extended — ${data.count} new instances scheduled` });
    },
    onError: () => toast({ title: "Failed to extend series", variant: "destructive" }),
  });

  const handleDuplicate = (event: Event & { rsvpCount: number }) => {
    setTitle(event.title); setDescription(event.description||""); setLocationText(event.locationText);
    setMaxCapacity(String(event.maxCapacity)); setStartsAt(""); setCreateError(""); setDuplicatingFrom(event.title);
    setRecurrenceRule(event.recurrenceRule || "none");
    setShowCreate(true);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  };

  const handleExtend = (event: Event & { rsvpCount: number }) => {
    extendMutation.mutate(event.id);
  };

  const resetForm = () => { setTitle(""); setDescription(""); setStartsAt(""); setLocationText(""); setMaxCapacity("20"); setRecurrenceRule("none"); setCoverImageUrl(null); setCreateError(""); setDuplicatingFrom(null); };

  useEffect(() => {
    if (autoOpenCreate) {
      resetForm();
      setShowCreate(true);
      setTimeout(() => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
      onAutoOpenConsumed?.();
    }
  }, [autoOpenCreate]);

  if (isLoading) return <div className="space-y-3"><div className="h-12 rounded-md animate-pulse" style={{background:"var(--warm-white)",border:"1.5px solid var(--warm-border)"}}/>{[1,2].map(i=><div key={i} className="h-32 rounded-[18px] animate-pulse" style={{background:"var(--warm-white)",border:"1.5px solid var(--warm-border)"}}/>)}</div>;

  return (
    <div className="space-y-4" data-testid="section-organizer-events">
      <button onClick={() => { if(showCreate){resetForm();setShowCreate(false);}else{resetForm();setShowCreate(true);} }} className="w-full bg-[var(--terra)] text-black rounded-md py-3 text-sm font-semibold" data-testid="button-create-event">{showCreate?"Cancel":"+ Create Event"}</button>

      {showCreate && (
        <div ref={formRef} className="bg-[var(--warm-white)] border-[1.5px] border-[var(--warm-border)] p-4 space-y-3" style={{ borderRadius: 18 }} data-testid="form-create-event">
          {duplicatingFrom && <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[var(--terra-pale)] border border-[rgba(255,255,255,0.15)]" data-testid="banner-duplicating"><div className="flex items-center gap-2 min-w-0"><Copy className="w-3.5 h-3.5 text-[var(--terra)] shrink-0"/><span className="text-xs font-medium text-[var(--terra)] truncate">Duplicating: {duplicatingFrom}</span></div><button onClick={resetForm} className="text-xs text-muted-foreground hover:text-foreground shrink-0" data-testid="button-clear-duplicate">Clear</button></div>}
          <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Event Title</label><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Weekend Trek to Talakona" className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30" data-testid="input-event-title"/></div>
          <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Description</label><textarea value={description} onChange={e=>setDescription(e.target.value)} rows={2} placeholder="What's this event about?" className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30 resize-none" data-testid="input-event-desc"/></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Date & Time</label><input type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)} className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30" data-testid="input-event-datetime"/></div>
            <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Max Capacity</label><input type="number" value={maxCapacity} onChange={e=>setMaxCapacity(e.target.value)} min="2" max="500" className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30" data-testid="input-event-capacity"/></div>
          </div>
          <div><label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">Location</label><input value={locationText} onChange={e=>setLocationText(e.target.value)} placeholder="Sri Venkateswara University Ground" className="w-full px-4 py-3 rounded-md border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--terra)]/30" data-testid="input-event-location"/></div>
          <div>
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block flex items-center gap-1.5"><Repeat className="w-3 h-3"/>Repeat</label>
            <div className="flex gap-2 flex-wrap">{[["none","Once"],["weekly","Weekly"],["biweekly","Bi-weekly"],["monthly","Monthly"]].map(([val,label])=><button key={val} type="button" onClick={()=>setRecurrenceRule(val)} className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-all ${recurrenceRule===val?"bg-[var(--terra-pale)] text-[var(--terra)] border-[rgba(255,255,255,0.2)]":"bg-[var(--warm-white)] border-[var(--warm-border)] text-muted-foreground"}`} data-testid={`button-recurrence-${val}`}>{label}</button>)}</div>
            {recurrenceRule!=="none"&&<p className="text-[11px] text-muted-foreground mt-1.5">We'll create 4 instances automatically</p>}
          </div>
          <ImageUpload value={coverImageUrl} onChange={setCoverImageUrl} label="Cover Photo (optional)"/>
          {createError&&<p className="text-xs text-destructive font-medium text-center" data-testid="text-event-error">{createError}</p>}
          <button onClick={()=>{if(!title.trim()||!startsAt||!locationText.trim())return;createMutation.mutate({title:title.trim(),description:description.trim(),startsAt,locationText:locationText.trim(),maxCapacity:parseInt(maxCapacity)||20,...(recurrenceRule!=="none"?{recurrenceRule}:{}),...(coverImageUrl?{coverImageUrl}:{})});}} disabled={createMutation.isPending||!title.trim()||!startsAt||!locationText.trim()} className="w-full bg-[var(--terra)] text-black rounded-md py-3 text-sm font-semibold disabled:opacity-50" data-testid="button-submit-event">{createMutation.isPending?"Creating...":"Create Event"}</button>
        </div>
      )}

      {events.length===0 && !showCreate ? (
        <div className="rounded-[18px] p-6 text-center space-y-3" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }} data-testid="text-no-events">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto" style={{ background: "var(--terra-pale)" }}>
            <Calendar className="w-7 h-7" style={{ color: "var(--terra)" }} />
          </div>
          <div>
            <p className="font-semibold text-sm text-foreground">No events yet</p>
            <p className="text-xs text-muted-foreground mt-1">Tap "Create Event" to schedule your first meetup and let members sign up</p>
          </div>
        </div>
      ) : events.length > 0 ? (
        <div className="space-y-2">{(()=>{
          const now=new Date(),todayStr=now.toDateString();
          const todayEvents=events.filter(e=>!e.isCancelled&&new Date(e.startsAt).toDateString()===todayStr);
          const otherEvents=events.filter(e=>e.isCancelled||new Date(e.startsAt).toDateString()!==todayStr);
          const grouped: { key: string; rule: string; label: string; events: typeof otherEvents }[]=[];
          const standalone: typeof otherEvents=[];
          const processed=new Set<string>();
          for(const ev of otherEvents){
            if(processed.has(ev.id))continue;
            if(ev.recurrenceRule){
              const siblings=otherEvents.filter(e=>e.title===ev.title&&e.recurrenceRule===ev.recurrenceRule&&!processed.has(e.id));
              if(siblings.length>1){
                const ruleLabel=ev.recurrenceRule==="weekly"?"Weekly":ev.recurrenceRule==="biweekly"?"Bi-weekly":"Monthly";
                grouped.push({key:`${ev.title}__${ev.recurrenceRule}`,rule:ev.recurrenceRule,label:`${ev.title} — ${ruleLabel} · ${siblings.length} instances`,events:siblings.sort((a,b)=>new Date(a.startsAt).getTime()-new Date(b.startsAt).getTime())});
                siblings.forEach(s=>processed.add(s.id));continue;
              }
            }
            standalone.push(ev);processed.add(ev.id);
          }
          return (<>{todayEvents.map(event=><EventTodayBanner key={`today-${event.id}`} event={event}/>)}{grouped.map(group=><RecurringEventGroup key={group.key} group={group} clubId={clubId} onDuplicate={handleDuplicate} onExtend={handleExtend} extendPending={extendMutation.isPending}/>)}{standalone.map(event=><EventCard key={event.id} event={event} clubId={clubId} onDuplicate={handleDuplicate}/>)}</>);
        })()}</div>
      ) : null}
    </div>
  );
}
