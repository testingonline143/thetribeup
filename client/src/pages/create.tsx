import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useLocation, useSearch } from "wouter";
import { CATEGORIES, CITIES } from "@shared/schema";
import type { Club, PlatformCity, ClubProposal } from "@shared/schema";
import {
  LogIn, Loader2, Type, AlignLeft, Tag, Link, PartyPopper,
  CalendarPlus, LayoutDashboard, Send, Info, ArrowLeft, ArrowRight,
  Phone, AtSign, MapPin, Repeat, Image,
} from "lucide-react";
import { ImageUpload } from "@/components/image-upload";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";

/* ─── Wizard answer shape ─────────────────────────────────────── */
interface WizardAnswers {
  category: string;
  story: string;
  phone: string;
  social: string;
  tribeName: string;
  oneLiner: string;
}

function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^[^.!?]+[.!?]/);
  if (match) return match[0].trim();
  return trimmed.slice(0, 120).trim();
}

const CONTACT_MARKER = "\nContact: ";

function buildMotivation(a: WizardAnswers): string {
  const contact = a.social ? `${a.phone} / ${a.social}` : a.phone;
  return `Vision: ${a.story}${CONTACT_MARKER}${contact}`;
}

function proposalToWizardAnswers(p: ClubProposal): WizardAnswers {
  let story = p.motivation;
  let phone = "";
  let social = "";

  const newlineIdx = p.motivation.lastIndexOf(CONTACT_MARKER);
  const legacyIdx = p.motivation.lastIndexOf(". Contact: ");

  const splitIdx = newlineIdx !== -1 ? newlineIdx : legacyIdx;
  const markerLen = newlineIdx !== -1 ? CONTACT_MARKER.length : ". Contact: ".length;

  if (splitIdx !== -1) {
    story = p.motivation.substring(0, splitIdx).replace(/^Vision:\s*/i, "").trim();
    const contactPart = p.motivation.substring(splitIdx + markerLen).trim();
    const slashIdx = contactPart.indexOf(" / ");
    if (slashIdx !== -1) {
      phone = contactPart.substring(0, slashIdx).trim();
      social = contactPart.substring(slashIdx + 3).trim();
    } else {
      phone = contactPart;
    }
  }

  return { category: p.category, story, phone, social, tribeName: p.clubName, oneLiner: p.shortDesc };
}

function wizardToFormValues(a: WizardAnswers) {
  return {
    clubName: a.tribeName,
    category: a.category,
    description: a.oneLiner,
    motivation: buildMotivation(a),
  };
}

/* ─── Page root ───────────────────────────────────────────────── */
export default function Create() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const initialTab = params.get("tab") === "event" ? "event" : "club";
  const preselectedClubId = params.get("clubId") || "";
  const fromEventId = params.get("from") || "";

  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const isOrganiser = user?.role === "organiser" || user?.role === "admin";
  const safeInitialTab = initialTab === "event" && !isOrganiser ? "club" : initialTab;
  const [activeTab, setActiveTab] = useState<"club" | "event">(safeInitialTab);
  const [createdClub, setCreatedClub] = useState<{ name: string; id: string } | null>(null);
  const [eventClubId, setEventClubId] = useState(preselectedClubId);

  useEffect(() => {
    if (!isOrganiser && activeTab === "event") setActiveTab("club");
    if (isOrganiser && initialTab === "event" && activeTab === "club") setActiveTab("event");
  }, [isOrganiser, activeTab, initialTab]);

  if (createdClub) {
    return (
      <div className="min-h-screen bg-background pb-24 px-4 pt-6">
        <div className="max-w-lg mx-auto flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
          <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "var(--terra-pale)" }}>
            <PartyPopper className="w-10 h-10" style={{ color: "var(--terra)" }} />
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground" data-testid="text-club-created-title">Your tribe is live!</h1>
          <p className="text-muted-foreground text-sm max-w-sm" data-testid="text-club-created-name">
            <span className="font-semibold" style={{ color: "var(--terra)" }}>{createdClub.name}</span> is now on the map. What would you like to do next?
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
            <button
              onClick={() => { setEventClubId(createdClub.id); setCreatedClub(null); setActiveTab("event"); }}
              className="flex-1 flex items-center justify-center gap-2 text-black rounded-xl py-4 font-bold text-sm"
              style={{ background: "var(--terra)", boxShadow: "var(--warm-shadow)" }}
              data-testid="button-create-first-event"
            >
              <CalendarPlus className="w-5 h-5" />
              Create First Event
            </button>
            <button
              onClick={() => navigate("/organizer")}
              className="flex-1 flex items-center justify-center gap-2 glass-card rounded-xl py-4 font-bold text-sm text-foreground"
              data-testid="button-go-dashboard"
            >
              <LayoutDashboard className="w-5 h-5" />
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24 px-4 pt-6">
      <div className="max-w-lg mx-auto">
        <h1 className="font-display italic text-3xl font-bold text-foreground mb-6" data-testid="text-create-title">
          {!isOrganiser ? "Start Your Own Tribe" : activeTab === "event" ? "Create Event" : "Create Club"}
        </h1>
        {activeTab === "club" ? (
          isAuthenticated ? (
            <ClubForm onSuccess={(name, id) => setCreatedClub({ name, id })} />
          ) : (
            <SignInPrompt message="Sign in to create a club" />
          )
        ) : isAuthenticated ? (
          <EventForm preselectedClubId={eventClubId} fromEventId={fromEventId} />
        ) : (
          <SignInPrompt message="Sign in to create an event" />
        )}
      </div>
    </div>
  );
}

/* ─── Sign-in prompt ──────────────────────────────────────────── */
function SignInPrompt({ message }: { message: string }) {
  return (
    <div className="glass-card rounded-xl p-8 text-center space-y-4">
      <LogIn className="w-10 h-10 mx-auto" style={{ color: "var(--terra)" }} />
      <p className="text-sm text-muted-foreground" data-testid="text-sign-in-prompt">{message}</p>
      <button
        onClick={() => { window.location.href = "/login"; }}
        className="text-black rounded-xl px-8 py-3 text-sm font-semibold"
        style={{ background: "var(--terra)" }}
        data-testid="button-sign-in-create"
      >
        Sign In
      </button>
    </div>
  );
}

/* ─── ClubForm — orchestrates wizard → proposal form ─────────── */
function ClubForm({ onSuccess }: { onSuccess: (name: string, id: string) => void }) {
  const { user } = useAuth();
  const isOrganiser = user?.role === "organiser" || user?.role === "admin";
  const searchString = useSearch();
  const editProposalId = new URLSearchParams(searchString).get("editProposal") || "";

  const [wizardDone, setWizardDone] = useState(false);
  const [wizardAnswers, setWizardAnswers] = useState<WizardAnswers | null>(null);

  const { data: myProposals, isLoading: proposalsLoading } = useQuery<ClubProposal[]>({
    queryKey: ["/api/club-proposals/mine"],
    enabled: !!editProposalId,
  });

  const editProposal = editProposalId && myProposals
    ? myProposals.find((p) => p.id === editProposalId) ?? null
    : null;

  if (isOrganiser) return <OrganizerClubForm onSuccess={onSuccess} />;

  if (editProposalId && proposalsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--terra)" }} />
      </div>
    );
  }

  if (editProposalId && myProposals && (!editProposal || editProposal.status !== "pending")) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-4" data-testid="edit-proposal-not-found">
        <p className="text-sm text-muted-foreground">
          {editProposal
            ? "This proposal has already been reviewed and can no longer be edited."
            : "This proposal could not be found."}
        </p>
        <button
          onClick={() => { window.location.href = "/profile"; }}
          className="text-black rounded-xl px-6 py-2.5 text-sm font-semibold"
          style={{ background: "var(--terra)" }}
          data-testid="button-back-to-profile"
        >
          View My Proposals
        </button>
      </div>
    );
  }

  if (!wizardDone) {
    const initialAnswers = editProposal ? proposalToWizardAnswers(editProposal) : undefined;
    return (
      <TribeWizard
        initialAnswers={initialAnswers}
        onComplete={(answers) => { setWizardAnswers(answers); setWizardDone(true); }}
      />
    );
  }

  const defaultValues = wizardAnswers ? wizardToFormValues(wizardAnswers) : undefined;
  const proposalCity = editProposal?.city ?? "Tirupati";

  return (
    <ProposalForm
      defaultValues={defaultValues}
      initialCity={proposalCity}
      proposalId={editProposalId || undefined}
    />
  );
}

/* ─── TribeWizard ─────────────────────────────────────────────── */
const WIZARD_STEPS = [
  {
    question: "What kind of tribe do you want to build?",
    hint: "e.g. Trekking, Photography, Book Club, Cycling...",
    field: "category" as keyof WizardAnswers,
    type: "input" as const,
  },
  {
    question: "Tell us your story — what kind of tribe do you want to create?",
    hint: "Share your vision, what brought you here, what you want members to experience...",
    field: "story" as keyof WizardAnswers,
    type: "textarea" as const,
  },
  {
    question: "How can we reach you?",
    hint: null,
    field: "phone" as keyof WizardAnswers,
    type: "contact" as const,
  },
  {
    question: "What would you call your tribe?",
    hint: "e.g. Tirupati Trekkers, Hyderabad Book Club...",
    field: "tribeName" as keyof WizardAnswers,
    type: "input" as const,
  },
  {
    question: "Write a one-liner about your tribe",
    hint: "A short, catchy description members will see first",
    field: "oneLiner" as keyof WizardAnswers,
    type: "input" as const,
  },
];

function TribeWizard({
  onComplete,
  initialAnswers,
}: {
  onComplete: (answers: WizardAnswers) => void;
  initialAnswers?: WizardAnswers;
}) {
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [answers, setAnswers] = useState<WizardAnswers>(
    initialAnswers ?? { category: "", story: "", phone: "", social: "", tribeName: "", oneLiner: "" }
  );
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [step]);

  const currentStep = WIZARD_STEPS[step];
  const totalSteps = WIZARD_STEPS.length;

  function getFieldValue(): string {
    return answers[currentStep.field] ?? "";
  }

  function setFieldValue(val: string) {
    setAnswers((prev) => ({ ...prev, [currentStep.field]: val }));
  }

  function validate(): boolean {
    if (currentStep.type === "contact") {
      if (!answers.phone.trim()) {
        toast({ title: "Please enter your phone number", variant: "destructive" });
        return false;
      }
      return true;
    }
    if (!getFieldValue().trim()) {
      toast({ title: "Please answer before continuing", variant: "destructive" });
      return false;
    }
    return true;
  }

  function goNext() {
    if (!validate()) return;
    if (step === totalSteps - 1) {
      const finalAnswers = { ...answers };
      if (!finalAnswers.oneLiner.trim() && finalAnswers.story) {
        finalAnswers.oneLiner = firstSentence(finalAnswers.story);
      }
      onComplete(finalAnswers);
      return;
    }
    const nextAnswers = { ...answers };
    if (step === 1 && !nextAnswers.oneLiner) {
      nextAnswers.oneLiner = firstSentence(nextAnswers.story);
      setAnswers(nextAnswers);
    }
    setAnimating(true);
    setTimeout(() => { setStep((s) => s + 1); setAnimating(false); }, 180);
  }

  function goBack() {
    if (step === 0) return;
    setAnimating(true);
    setTimeout(() => { setStep((s) => s - 1); setAnimating(false); }, 180);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && currentStep.type !== "textarea") {
      e.preventDefault();
      goNext();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex gap-1.5 mb-5">
          {WIZARD_STEPS.map((_, i) => (
            <div
              key={i}
              className="h-1 flex-1 rounded-full transition-all duration-300"
              style={{ background: i <= step ? "var(--terra)" : "var(--ink3, rgba(0,0,0,0.12))" }}
            />
          ))}
        </div>
        <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: "var(--terra)" }}>
          Step {step + 1} of {totalSteps}
        </p>
        <h2
          className="font-display text-2xl font-bold text-foreground leading-snug transition-opacity duration-200"
          style={{ opacity: animating ? 0 : 1 }}
        >
          {currentStep.question}
        </h2>
      </div>

      <div
        className="transition-all duration-200"
        style={{ opacity: animating ? 0 : 1, transform: animating ? "translateY(6px)" : "translateY(0)" }}
      >
        {currentStep.type === "input" && (
          <Input
            ref={inputRef as React.Ref<HTMLInputElement>}
            placeholder={currentStep.hint ?? ""}
            value={getFieldValue()}
            onChange={(e) => setFieldValue(e.target.value)}
            onKeyDown={handleKeyDown}
            className="glass-card rounded-xl text-base py-3 px-4 h-auto"
            data-testid={`wizard-input-${currentStep.field}`}
          />
        )}

        {currentStep.type === "textarea" && (
          <textarea
            ref={inputRef as React.Ref<HTMLTextAreaElement>}
            placeholder={currentStep.hint ?? ""}
            rows={5}
            value={getFieldValue()}
            onChange={(e) => setFieldValue(e.target.value)}
            className="w-full px-4 py-3 glass-card rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
            data-testid="wizard-input-story"
          />
        )}

        {currentStep.type === "contact" && (
          <div className="space-y-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                <Phone className="w-3.5 h-3.5" />
                Phone Number
              </label>
              <Input
                ref={inputRef as React.Ref<HTMLInputElement>}
                type="tel"
                placeholder="+91 98765 43210"
                value={answers.phone}
                onChange={(e) => setAnswers((prev) => ({ ...prev, phone: e.target.value }))}
                onKeyDown={handleKeyDown}
                className="glass-card rounded-xl"
                data-testid="wizard-input-phone"
              />
            </div>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                <AtSign className="w-3.5 h-3.5" />
                Social Handle <span className="normal-case font-normal">(optional)</span>
              </label>
              <Input
                type="text"
                placeholder="@yourhandle or profile link"
                value={answers.social}
                onChange={(e) => setAnswers((prev) => ({ ...prev, social: e.target.value }))}
                onKeyDown={handleKeyDown}
                className="glass-card rounded-xl"
                data-testid="wizard-input-social"
              />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 pt-2">
        {step > 0 && (
          <button
            onClick={goBack}
            className="flex items-center gap-1.5 px-4 py-3 rounded-xl text-sm font-semibold text-muted-foreground glass-card"
            data-testid="wizard-button-back"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        )}
        <button
          onClick={goNext}
          className="flex-1 flex items-center justify-center gap-2 text-black rounded-xl py-3.5 font-bold text-sm"
          style={{ background: "var(--terra)" }}
          data-testid="wizard-button-continue"
        >
          {step === totalSteps - 1 ? "Review Proposal" : "Continue"}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

/* ─── ProposalForm (updated — no frequency, accepts pre-fills) ── */
interface ProposalFormDefaults {
  clubName: string;
  category: string;
  description: string;
  motivation: string;
}

function ProposalForm({
  defaultValues,
  initialCity = "Tirupati",
  proposalId,
}: {
  defaultValues?: ProposalFormDefaults;
  initialCity?: string;
  proposalId?: string;
}) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const isEditMode = !!proposalId;

  const [clubName, setClubName] = useState(defaultValues?.clubName ?? "");
  const [description, setDescription] = useState(defaultValues?.description ?? "");
  const [category, setCategory] = useState(defaultValues?.category ?? "");
  const [city, setCity] = useState(initialCity);
  const [motivation, setMotivation] = useState(defaultValues?.motivation ?? "");
  const [submitted, setSubmitted] = useState(false);

  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cityNames: string[] = cityData?.map((c) => c.name) ?? [...CITIES];

  const proposalMutation = useMutation({
    mutationFn: async () => {
      const payload = { clubName, category, vibe: "casual", shortDesc: description, city, motivation };
      const res = isEditMode
        ? await apiRequest("PATCH", `/api/club-proposals/${proposalId}`, payload)
        : await apiRequest("POST", "/api/club-proposals", payload);
      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: "Failed to submit proposal" }));
        throw new Error(data.message || "Failed to submit proposal");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/club-proposals/mine"] });
      setSubmitted(true);
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubName || clubName.length < 3) {
      toast({ title: "Club name must be at least 3 characters", variant: "destructive" });
      return;
    }
    if (!category) {
      toast({ title: "Please enter a category", variant: "destructive" });
      return;
    }
    if (!description.trim()) {
      toast({ title: "Please describe your club", variant: "destructive" });
      return;
    }
    if (!motivation.trim()) {
      toast({ title: "Please fill in your motivation", variant: "destructive" });
      return;
    }
    proposalMutation.mutate();
  };

  if (submitted) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-4" data-testid="proposal-success">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto" style={{ background: "var(--terra-pale)" }}>
          <Send className="w-8 h-8" style={{ color: "var(--terra)" }} />
        </div>
        <h2 className="font-display text-2xl font-bold text-foreground">
          {isEditMode ? "Proposal Updated!" : "Proposal Submitted!"}
        </h2>
        <p className="text-sm text-muted-foreground max-w-xs mx-auto">
          {isEditMode
            ? "Your proposal has been updated and is under review."
            : "Your club proposal is under review. We'll notify you once it's approved — usually within 1–2 days."}
        </p>
        <button
          onClick={() => navigate("/profile")}
          className="w-full text-black rounded-xl py-3 font-semibold text-sm"
          style={{ background: "var(--terra)" }}
          data-testid="button-view-proposal-status"
        >
          View Proposal Status
        </button>
        <button
          onClick={() => navigate("/home")}
          className="w-full glass-card rounded-xl py-3 font-semibold text-sm text-foreground"
          data-testid="button-back-home"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl text-xs" style={{ background: "rgba(255,255,255,0.05)", color: "var(--terra)" }}>
        <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        <span>
          {isEditMode
            ? "Review your details below and update anything you'd like to change."
            : "Your submission will be reviewed by our team. Once approved, you'll become the organiser of your tribe."}
        </span>
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
          <Type className="w-3.5 h-3.5" />
          TRIBE NAME
        </label>
        <Input
          placeholder="e.g. Tirupati Trekking Club"
          className="glass-card rounded-xl"
          value={clubName}
          onChange={(e) => setClubName(e.target.value)}
          data-testid="input-club-name"
        />
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
          <AlignLeft className="w-3.5 h-3.5" />
          ONE-LINER DESCRIPTION
        </label>
        <Input
          placeholder="A short, catchy description for your tribe"
          className="glass-card rounded-xl"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          data-testid="input-full-desc"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
            <Tag className="w-3.5 h-3.5" />
            CATEGORY
          </label>
          <Input
            placeholder="e.g. Trekking"
            className="glass-card rounded-xl"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            data-testid="input-category"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
            <MapPin className="w-3.5 h-3.5 inline mr-1" />
            CITY
          </label>
          <Select onValueChange={setCity} value={city}>
            <SelectTrigger className="glass-card rounded-xl" data-testid="select-city">
              <SelectValue placeholder="Select City" />
            </SelectTrigger>
            <SelectContent>
              {cityNames.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
          <AlignLeft className="w-3.5 h-3.5" />
          YOUR STORY & MOTIVATION
        </label>
        <textarea
          placeholder="Tell us your vision, what inspired you, and your contact details..."
          rows={4}
          className="w-full px-3 py-2 glass-card rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
          value={motivation}
          onChange={(e) => setMotivation(e.target.value)}
          data-testid="input-motivation"
        />
      </div>

      <button
        type="submit"
        disabled={proposalMutation.isPending}
        className="w-full text-black rounded-xl py-4 font-bold text-lg transition-all disabled:opacity-60 flex items-center justify-center gap-2"
        style={{ background: "var(--terra)" }}
        data-testid="button-submit-proposal"
      >
        {proposalMutation.isPending ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            {isEditMode ? "Updating..." : "Submitting..."}
          </>
        ) : (
          <>
            <Send className="w-5 h-5" />
            {isEditMode ? "Update Proposal" : "Submit Proposal"}
          </>
        )}
      </button>
    </form>
  );
}

/* ─── OrganizerClubForm (unchanged) ──────────────────────────── */
function OrganizerClubForm({ onSuccess }: { onSuccess: (name: string, id: string) => void }) {
  const { toast } = useToast();

  const [clubName, setClubName] = useState("");
  const [fullDesc, setFullDesc] = useState("");
  const [category, setCategory] = useState("");
  const [schedule, setSchedule] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [organizerName, setOrganizerName] = useState("");
  const [location, setLocation] = useState("");
  const [city, setCity] = useState("Tirupati");
  const [shortDesc, setShortDesc] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);

  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cityNames: string[] = cityData?.map((c) => c.name) ?? [...CITIES];

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/clubs/create", {
        name: clubName, category, shortDesc, fullDesc, schedule, location,
        organizerName, whatsappNumber, city, coverImageUrl: coverImageUrl ?? undefined,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: "Failed to create club" }));
        throw new Error(data.message || "Failed to create club");
      }
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/my-clubs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/my-club"] });
      queryClient.invalidateQueries({ queryKey: ["/api/clubs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      toast({ title: "Success!", description: data.message || "Club created live!" });
      onSuccess(clubName, data.club?.id || "");
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubName || clubName.length < 3) {
      toast({ title: "Club name must be at least 3 characters", variant: "destructive" });
      return;
    }
    if (!category) {
      toast({ title: "Please select a category", variant: "destructive" });
      return;
    }
    createMutation.mutate();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <ImageUpload value={coverImageUrl} onChange={setCoverImageUrl} label="Club Cover Photo" />

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
          <Type className="w-3.5 h-3.5" />
          TRIBE NAME
        </label>
        <Input
          placeholder="e.g. Tirupati Trekking Club"
          className="glass-card rounded-xl"
          value={clubName}
          onChange={(e) => setClubName(e.target.value)}
          data-testid="input-club-name"
        />
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
          <AlignLeft className="w-3.5 h-3.5" />
          DESCRIPTION
        </label>
        <textarea
          placeholder="What is this tribe about?"
          rows={4}
          className="w-full px-3 py-2 glass-card rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
          value={fullDesc}
          onChange={(e) => setFullDesc(e.target.value)}
          data-testid="input-full-desc"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
            <Tag className="w-3.5 h-3.5" />
            CATEGORY
          </label>
          <Select onValueChange={setCategory} value={category}>
            <SelectTrigger className="glass-card rounded-xl" data-testid="select-category">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
            <Repeat className="w-3.5 h-3.5" />
            FREQUENCY
          </label>
          <Input
            placeholder="Weekly"
            className="glass-card rounded-xl"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            data-testid="input-schedule"
          />
        </div>
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
          <Link className="w-3.5 h-3.5" />
          WHATSAPP LINK
        </label>
        <Input
          placeholder="https://chat.whatsapp.com/..."
          className="glass-card rounded-xl"
          value={whatsappNumber}
          onChange={(e) => setWhatsappNumber(e.target.value)}
          data-testid="input-whatsapp"
        />
      </div>

      <div>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
          ORGANIZER NAME
        </label>
        <Input
          placeholder="Your name"
          className="glass-card rounded-xl"
          value={organizerName}
          onChange={(e) => setOrganizerName(e.target.value)}
          data-testid="input-organizer-name"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
            LOCATION
          </label>
          <Input
            placeholder="e.g. SV University"
            className="glass-card rounded-xl"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            data-testid="input-location"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
            CITY
          </label>
          <Select onValueChange={setCity} value={city}>
            <SelectTrigger className="glass-card rounded-xl" data-testid="select-city">
              <SelectValue placeholder="Select City" />
            </SelectTrigger>
            <SelectContent>
              {cityNames.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          SHORT DESCRIPTION
        </label>
        <Input
          placeholder="One-liner about your club"
          className="glass-card rounded-xl"
          value={shortDesc}
          onChange={(e) => setShortDesc(e.target.value)}
          data-testid="input-short-desc"
        />
      </div>

      <button
        type="submit"
        disabled={createMutation.isPending}
        className="w-full text-black rounded-xl py-4 font-bold text-lg transition-all disabled:opacity-60"
        style={{ background: "var(--terra)" }}
        data-testid="button-launch-club"
      >
        {createMutation.isPending ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Creating...
          </span>
        ) : "Launch Club"}
      </button>
    </form>
  );
}

/* ─── EventForm (original — unchanged from pre-wizard) ────────── */
function EventForm({ preselectedClubId, fromEventId }: { preselectedClubId?: string; fromEventId?: string }) {
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const { data: myClubs = [], isLoading: clubsLoading } = useQuery<Club[]>({
    queryKey: ["/api/organizer/my-clubs"],
  });

  const { data: baseEvent } = useQuery<{ id: string; title: string; description: string | null; locationText: string; maxCapacity: number; recurrenceRule: string | null; startsAt: string; clubId: string }>({
    queryKey: ["/api/events", fromEventId],
    queryFn: async () => {
      const res = await fetch(`/api/events/${fromEventId}`);
      if (!res.ok) return null;
      const data = await res.json();
      return data;
    },
    enabled: !!fromEventId,
  });

  const [selectedClubId, setSelectedClubId] = useState(preselectedClubId || "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dateTime, setDateTime] = useState("");
  const [locationText, setLocationText] = useState("");
  const [maxCapacity, setMaxCapacity] = useState("");
  const [recurrenceRule, setRecurrenceRule] = useState("none");
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!baseEvent) return;
    const base = new Date(baseEvent.startsAt);
    if (baseEvent.recurrenceRule === "weekly") base.setDate(base.getDate() + 7);
    else if (baseEvent.recurrenceRule === "biweekly") base.setDate(base.getDate() + 14);
    else if (baseEvent.recurrenceRule === "monthly") base.setMonth(base.getMonth() + 1);
    else base.setDate(base.getDate() + 7);
    const pad = (n: number) => n.toString().padStart(2, "0");
    const nextDate = `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}T${pad(base.getHours())}:${pad(base.getMinutes())}`;
    setTitle(baseEvent.title);
    setDescription(baseEvent.description || "");
    setLocationText(baseEvent.locationText);
    setMaxCapacity(String(baseEvent.maxCapacity));
    setRecurrenceRule(baseEvent.recurrenceRule || "none");
    setDateTime(nextDate);
    if (!preselectedClubId) setSelectedClubId(baseEvent.clubId);
  }, [baseEvent?.id]);

  const effectiveClubId = selectedClubId || (myClubs.length === 1 ? myClubs[0].id : "");

  const createEventMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/clubs/${effectiveClubId}/events`, {
        title,
        description,
        startsAt: new Date(dateTime).toISOString(),
        locationText,
        maxCapacity: parseInt(maxCapacity) || 50,
        recurrenceRule: recurrenceRule !== "none" ? recurrenceRule : null,
        coverImageUrl: coverImageUrl ?? undefined,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: "Failed to create event" }));
        throw new Error(data.message || "Failed to create event");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Event created successfully!" });
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setTitle("");
      setDescription("");
      setDateTime("");
      setLocationText("");
      setMaxCapacity("");
      setRecurrenceRule("none");
      navigate("/organizer");
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveClubId) {
      toast({ title: "Please select a club", variant: "destructive" });
      return;
    }
    if (!title) {
      toast({ title: "Please enter an event title", variant: "destructive" });
      return;
    }
    if (!dateTime) {
      toast({ title: "Please select a date and time", variant: "destructive" });
      return;
    }
    createEventMutation.mutate();
  };

  if (clubsLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: "var(--terra)" }} />
      </div>
    );
  }

  if (myClubs.length === 0) {
    return (
      <div className="glass-card rounded-xl p-8 text-center space-y-3">
        <p className="text-muted-foreground text-sm" data-testid="text-no-club">
          Create a club first to add events.
        </p>
        <button
          onClick={() => {
            const tabBtn = document.querySelector('[data-testid="tab-new-club"]') as HTMLButtonElement;
            tabBtn?.click();
          }}
          className="text-sm font-semibold"
          style={{ color: "var(--terra)" }}
          data-testid="button-switch-to-club"
        >
          Go to New Club
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {myClubs.length > 1 && (
        <div>
          <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
            CLUB
          </label>
          <Select onValueChange={setSelectedClubId} value={effectiveClubId}>
            <SelectTrigger className="glass-card rounded-xl" data-testid="select-event-club">
              <SelectValue placeholder="Select a club" />
            </SelectTrigger>
            <SelectContent>
              {myClubs.map((club) => (
                <SelectItem key={club.id} value={club.id}>
                  {club.emoji} {club.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {myClubs.length === 1 && (
        <div className="glass-card rounded-xl px-4 py-3 flex items-center gap-2">
          <span className="text-lg">{myClubs[0].emoji}</span>
          <span className="text-sm font-medium text-foreground">{myClubs[0].name}</span>
        </div>
      )}

      <ImageUpload value={coverImageUrl} onChange={setCoverImageUrl} label="Event Cover Photo" />

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          EVENT TITLE
        </label>
        <Input
          placeholder="Event title"
          className="glass-card rounded-xl"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          data-testid="input-event-title"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          DESCRIPTION
        </label>
        <textarea
          placeholder="Describe the event..."
          rows={4}
          className="w-full px-3 py-2 glass-card rounded-xl text-sm text-foreground focus:outline-none focus:ring-2 resize-none"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          data-testid="input-event-description"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          DATE & TIME
        </label>
        <Input
          type="datetime-local"
          className="glass-card rounded-xl"
          value={dateTime}
          onChange={(e) => setDateTime(e.target.value)}
          data-testid="input-event-datetime"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          LOCATION
        </label>
        <Input
          placeholder="Event location"
          className="glass-card rounded-xl"
          value={locationText}
          onChange={(e) => setLocationText(e.target.value)}
          data-testid="input-event-location"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          MAX CAPACITY
        </label>
        <Input
          type="number"
          placeholder="50"
          className="glass-card rounded-xl"
          value={maxCapacity}
          onChange={(e) => setMaxCapacity(e.target.value)}
          data-testid="input-event-capacity"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          REPEATS
        </label>
        <Select onValueChange={setRecurrenceRule} value={recurrenceRule}>
          <SelectTrigger className="glass-card rounded-xl" data-testid="select-recurrence">
            <SelectValue placeholder="Does not repeat" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Does not repeat</SelectItem>
            <SelectItem value="weekly">Weekly</SelectItem>
            <SelectItem value="biweekly">Every 2 Weeks</SelectItem>
            <SelectItem value="monthly">Monthly</SelectItem>
          </SelectContent>
        </Select>
        {recurrenceRule !== "none" && (
          <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5" data-testid="text-recurrence-info">
            <Repeat className="w-3 h-3 shrink-0" />
            Next 4 dates will be auto-created
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={createEventMutation.isPending}
        className="w-full text-black rounded-xl py-4 font-bold text-lg transition-all disabled:opacity-60"
        style={{ background: "var(--terra)" }}
        data-testid="button-create-event"
      >
        {createEventMutation.isPending ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 animate-spin" />
            Creating...
          </span>
        ) : (
          "Create Event"
        )}
      </button>
    </form>
  );
}
