import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  IndianRupee, TrendingUp, Clock, CheckCircle2, XCircle,
  Save, RefreshCw, Banknote, Smartphone, AlertCircle,
  ArrowRight, Wallet, Sparkles, ChevronRight, Lock,
  ShieldCheck, CircleDot, X, Ticket, ChevronDown, ChevronUp,
  Download, ChevronLeft, Percent, Tag, FileText,
} from "lucide-react";
import {
  BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";
import type { Club } from "@shared/schema";

interface TicketTypeBreakdown {
  name: string;
  priceEach: number;
  count: number;
  subtotal: number;
}

interface EventBreakdown {
  eventId: string;
  eventTitle: string;
  startsAt: string | null;
  totalTicketsSold: number;
  totalRevenue: number;
  ticketTypes: TicketTypeBreakdown[];
}

interface EarningsSummary {
  totalTransferred: number;
  totalPending: number;
  totalFailed: number;
  totalTransactionCount: number;
  totalTransferredCount: number;
  totalPendingCount: number;
  totalFailedCount: number;
  recentTransactions: EarningTransaction[];
  grandTotal: number;
  monthlyRevenue: Array<{ month: string; revenue: number }>;
  eventBreakdown: EventBreakdown[];
  commissionType: string | null;
  commissionValue: number | null;
  commissionSetByAdmin: boolean | null;
}

interface PaginatedTx {
  transactions: (EarningTransaction & { ticketTypeName: string | null })[];
  total: number;
}

interface EarningTransaction {
  id: string;
  eventId: string;
  eventTitle?: string;
  totalAmount: number;
  baseAmount: number;
  platformFee: number;
  status: string;
  createdAt: string;
  razorpayPaymentId: string;
  razorpayTransferId?: string | null;
}

interface PayoutSetup {
  payoutsEnabled: boolean;
  payoutMethod: string;
  bankAccountName?: string | null;
  maskedAccountNumber?: string | null;
  maskedIfsc?: string | null;
  maskedUpiId?: string | null;
  payoutConfigured: boolean;
}

function fmt(paise: number) {
  return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtShort(paise: number) {
  const val = paise / 100;
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${val.toFixed(0)}`;
}

function StatusBadge({ status }: { status: string }) {
  const cfg: Record<string, { cls: string; label: string }> = {
    transferred: { cls: "bg-emerald-50 text-emerald-700 border-emerald-200", label: "Transferred" },
    pending:     { cls: "bg-amber-50 text-amber-700 border-amber-200",   label: "Pending" },
    failed:      { cls: "bg-red-50 text-red-700 border-red-200",         label: "Failed" },
  };
  const { cls, label } = cfg[status] ?? { cls: "bg-gray-50 text-gray-600 border-gray-200", label: status };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cls}`}>{label}</span>
  );
}

function StatCard({ label, value, sub, color, icon: Icon, accent }: {
  label: string; value: string; sub?: string;
  color: string; icon: React.ElementType; accent?: string;
}) {
  return (
    <div
      className="rounded-2xl p-4 flex flex-col justify-between min-h-[90px] relative overflow-hidden"
      style={{ background: accent ?? "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
    >
      <div
        className="absolute inset-0 opacity-[0.04] rounded-2xl"
        style={{ background: `radial-gradient(circle at top right, ${color}, transparent 70%)` }}
      />
      <div className="flex items-center gap-1.5 mb-2 relative">
        <Icon className="w-3.5 h-3.5" style={{ color }} />
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "var(--muted-warm)" }}>{label}</span>
      </div>
      <div className="relative">
        <div className="font-display text-2xl font-black leading-none" style={{ color }}>{value}</div>
        {sub && <div className="text-[10px] mt-1" style={{ color: "var(--muted-warm)" }}>{sub}</div>}
      </div>
    </div>
  );
}

export default function EarningsTab({ club }: { club: Club }) {
  const { toast } = useToast();
  const [showPayoutForm, setShowPayoutForm] = useState(false);
  const [payoutMethod, setPayoutMethod] = useState<"bank" | "upi">("bank");
  const [bankAccountName, setBankAccountName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [upiId, setUpiId] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "transferred" | "pending" | "failed">("all");
  const [txPage, setTxPage] = useState(1);
  const [exportPending, setExportPending] = useState(false);
  const [payoutSkipped, setPayoutSkipped] = useState(false);
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());

  const TX_PAGE_SIZE = 10;

  function toggleEvent(eventId: string) {
    setExpandedEvents(prev => {
      const next = new Set(prev);
      if (next.has(eventId)) next.delete(eventId); else next.add(eventId);
      return next;
    });
  }

  const { data: earnings, isLoading: earningsLoading } = useQuery<EarningsSummary>({
    queryKey: ["/api/organizer/clubs", club.id, "earnings"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/organizer/clubs/${club.id}/earnings`);
      if (!res.ok) throw new Error("Failed to fetch earnings");
      return res.json();
    },
  });

  const { data: payoutSetup, isLoading: setupLoading } = useQuery<PayoutSetup>({
    queryKey: ["/api/organizer/clubs", club.id, "payout-setup"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/organizer/clubs/${club.id}/payout-setup`);
      if (!res.ok) throw new Error("Failed to fetch payout setup");
      return res.json();
    },
  });

  const savePayoutMutation = useMutation({
    mutationFn: async () => {
      const body: Record<string, string> = { payoutMethod };
      if (payoutMethod === "bank") {
        Object.assign(body, { bankAccountName, bankAccountNumber, bankIfsc });
      } else {
        Object.assign(body, { upiId });
      }
      const res = await apiRequest("POST", `/api/organizer/clubs/${club.id}/payout-setup`, body);
      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: "Failed to save" }));
        throw new Error(data.message || "Failed to save payout details");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/organizer/clubs", club.id, "payout-setup"] });
      setShowPayoutForm(false);
      setBankAccountName(""); setBankAccountNumber(""); setBankIfsc(""); setUpiId("");
      toast({ title: "Payout details saved!", description: "Your details are ready for when payouts go live." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const { data: txData, isLoading: txLoading } = useQuery<PaginatedTx>({
    queryKey: ["/api/organizer/clubs", club.id, "earnings/all", statusFilter, txPage],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(txPage), limit: String(TX_PAGE_SIZE) });
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await apiRequest("GET", `/api/organizer/clubs/${club.id}/earnings/all?${params}`);
      if (!res.ok) throw new Error("Failed to fetch transactions");
      return res.json();
    },
  });

  async function handleExportCSV() {
    setExportPending(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      const res = await apiRequest("GET", `/api/organizer/clubs/${club.id}/earnings/export?${params}`);
      if (!res.ok) { toast({ title: "Export failed", variant: "destructive" }); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `earnings-${club.id}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast({ title: "Export failed", description: "Could not download CSV", variant: "destructive" });
    } finally {
      setExportPending(false);
    }
  }

  const filteredTxs = txData?.transactions ?? [];
  const totalBase = filteredTxs.reduce((s, t) => s + t.baseAmount, 0);
  const totalFee = filteredTxs.reduce((s, t) => s + t.platformFee, 0);
  const txTotal = txData?.total ?? 0;
  const txTotalPages = Math.ceil(txTotal / TX_PAGE_SIZE);
  const hasPending = (earnings?.totalPending ?? 0) > 0 || (earnings?.totalFailed ?? 0) > 0;
  const showSetupCta = !payoutSkipped && !payoutSetup?.payoutConfigured && !showPayoutForm;

  function commissionLabel(): string {
    if (!earnings) return "";
    if (earnings.commissionSetByAdmin && earnings.commissionValue !== null) {
      if (earnings.commissionType === "fixed") {
        return `₹${(earnings.commissionValue / 100).toFixed(0)} fixed per ticket`;
      }
      return `${(earnings.commissionValue / 100).toFixed(0)}% of ticket price`;
    }
    return "7% of ticket price (default)";
  }

  return (
    <div className="space-y-5" data-testid="section-earnings">

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div
        className="rounded-[22px] p-5 relative overflow-hidden"
        style={{ background: "var(--ink)", border: "1.5px solid var(--ink2)" }}
        data-testid="section-earnings-hero"
      >
        {/* Background glow */}
        <div
          className="absolute top-0 right-0 w-48 h-48 rounded-full blur-3xl opacity-20"
          style={{ background: "var(--terra)", transform: "translate(30%, -30%)" }}
        />
        <div className="relative">
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-3.5 h-3.5" style={{ color: "var(--terra-light)" }} />
            <span className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.5)" }}>
              Your Earnings
            </span>
          </div>

          {earningsLoading ? (
            <div className="h-10 w-40 rounded-xl animate-pulse mt-1" style={{ background: "rgba(255,255,255,0.1)" }} />
          ) : (
            <div className="font-display text-4xl font-black text-white leading-none mt-1">
              {fmtShort(earnings?.grandTotal ?? 0)}
            </div>
          )}
          <div className="text-[11px] mt-1" style={{ color: "rgba(255,255,255,0.45)" }}>net ticket revenue</div>

          <div className="flex items-center gap-3 mt-3">
            {earningsLoading ? (
              <div className="h-4 w-48 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.1)" }} />
            ) : (
              <>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.6)" }}>
                    {fmt(earnings?.totalTransferred ?? 0)} transferred
                  </span>
                </div>
                {(earnings?.totalPending ?? 0) > 0 && (
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-amber-400" />
                    <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.6)" }}>
                      {fmt(earnings!.totalPending)} pending
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Payout status indicator inside hero */}
          <div
            className="mt-4 flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: payoutSetup?.payoutConfigured ? "rgba(52,211,153,0.15)" : "rgba(255,255,255,0.07)", border: `1px solid ${payoutSetup?.payoutConfigured ? "rgba(52,211,153,0.3)" : "rgba(255,255,255,0.12)"}` }}
          >
            {setupLoading ? (
              <div className="h-4 w-36 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.1)" }} />
            ) : payoutSetup?.payoutConfigured ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="text-[11px] text-emerald-300 font-semibold">
                  Payout account configured
                  {payoutSetup.payoutMethod === "upi"
                    ? ` · UPI: ${payoutSetup.maskedUpiId}`
                    : ` · ${payoutSetup.bankAccountName}`}
                </span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="text-[11px] text-amber-300 font-semibold">Payout account not set up yet</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Stats row ────────────────────────────────────────────────────── */}
      {earningsLoading ? (
        <div className="grid grid-cols-2 gap-3">
          {[1,2].map(i => <div key={i} className="h-24 rounded-2xl animate-pulse" style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }} />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <StatCard
            label="Transferred"
            value={fmt(earnings?.totalTransferred ?? 0)}
            sub="paid to your account"
            color="#16a34a"
            icon={CheckCircle2}
            accent={earnings?.totalTransferred ? "rgba(22,163,74,0.05)" : undefined}
          />
          <StatCard
            label="Pending"
            value={fmt(earnings?.totalPending ?? 0)}
            sub={(earnings?.totalFailed ?? 0) > 0 ? `${fmt(earnings!.totalFailed)} failed` : "in transit"}
            color={hasPending ? "#d97706" : "var(--muted-warm)"}
            icon={Clock}
            accent={hasPending ? "rgba(245,158,11,0.05)" : undefined}
          />
        </div>
      )}

      {/* ── Pending Balance Card ─────────────────────────────────────────── */}
      {!earningsLoading && ((earnings?.totalPending ?? 0) > 0 || (earnings?.totalFailed ?? 0) > 0) && (
        <div
          className="rounded-[22px] p-4"
          style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
          data-testid="section-pending-balance"
        >
          <div className="flex items-center gap-2 mb-3">
            <Wallet className="w-4 h-4" style={{ color: "var(--terra)" }} />
            <h3 className="text-sm font-bold text-foreground">Pending Balance</h3>
          </div>
          <div className="space-y-2">
            {(earnings?.totalPending ?? 0) > 0 && (
              <div className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: "rgba(245,158,11,0.07)", border: "1px solid rgba(245,158,11,0.2)" }}>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <div>
                    <div className="text-[12px] font-bold text-amber-800">In Transit</div>
                    <div className="text-[10px] text-amber-600">{earnings!.totalPendingCount} transaction{earnings!.totalPendingCount !== 1 ? "s" : ""} awaiting payout</div>
                  </div>
                </div>
                <div className="text-sm font-black text-amber-700">{fmt(earnings!.totalPending)}</div>
              </div>
            )}
            {(earnings?.totalFailed ?? 0) > 0 && (
              <div className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.2)" }}>
                <div className="flex items-center gap-2">
                  <XCircle className="w-3.5 h-3.5 text-red-600" />
                  <div>
                    <div className="text-[12px] font-bold text-red-800">Transfer Failed</div>
                    <div className="text-[10px] text-red-600">{earnings!.totalFailedCount} transaction{earnings!.totalFailedCount !== 1 ? "s" : ""} — admin can retry</div>
                  </div>
                </div>
                <div className="text-sm font-black text-red-700">{fmt(earnings!.totalFailed)}</div>
              </div>
            )}
            <div className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: "rgba(22,163,74,0.06)", border: "1px solid rgba(22,163,74,0.15)" }}>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                <div>
                  <div className="text-[12px] font-bold text-green-800">Paid Out</div>
                  <div className="text-[10px] text-green-600">{earnings?.totalTransferredCount ?? 0} transfer{(earnings?.totalTransferredCount ?? 0) !== 1 ? "s" : ""} completed</div>
                </div>
              </div>
              <div className="text-sm font-black text-green-700">{fmt(earnings?.totalTransferred ?? 0)}</div>
            </div>
          </div>
        </div>
      )}

      {/* ── Monthly Earnings Chart ───────────────────────────────────────── */}
      {earnings?.monthlyRevenue && (
        <div
          className="rounded-[22px] p-4"
          style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
          data-testid="section-monthly-chart"
        >
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4" style={{ color: "var(--terra)" }} />
            <h3 className="text-sm font-bold text-foreground">Monthly Earnings</h3>
            <span className="text-[10px] ml-auto" style={{ color: "var(--muted-warm)" }}>last 6 months</span>
          </div>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart
              data={earnings.monthlyRevenue.map(r => ({ ...r, label: r.month.slice(5), displayRevenue: r.revenue / 100 }))}
              barSize={26}
            >
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--muted-warm)" }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--muted-warm)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={v => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`}
                width={40}
              />
              <Tooltip
                formatter={(val: number) => [`₹${val.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`, "Earnings"]}
                contentStyle={{ background: "var(--ink)", border: "none", borderRadius: 10, fontSize: 11, color: "#fff" }}
                cursor={{ fill: "rgba(0,0,0,0.04)" }}
              />
              <Bar dataKey="displayRevenue" radius={[6, 6, 0, 0]}>
                {earnings.monthlyRevenue.map((_, i) => (
                  <Cell
                    key={i}
                    fill={i === earnings.monthlyRevenue.length - 1 ? "var(--terra)" : "rgba(180,130,70,0.3)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ── Revenue by Event ─────────────────────────────────────────────── */}
      <div
        className="rounded-[22px] overflow-hidden"
        style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
        data-testid="section-revenue-breakdown"
      >
        <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: "1px solid var(--warm-border)" }}>
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4" style={{ color: "var(--terra)" }} />
            <h3 className="text-sm font-bold text-foreground">Revenue by Event</h3>
          </div>
          {earnings && earnings.eventBreakdown.length > 0 && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: "var(--cream)", color: "var(--muted-warm)" }}>
              {earnings.eventBreakdown.length} event{earnings.eventBreakdown.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {earningsLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="space-y-2">
                <div className="h-5 w-2/3 rounded-lg animate-pulse" style={{ background: "var(--cream)" }} />
                <div className="h-4 w-1/3 rounded animate-pulse" style={{ background: "var(--cream)" }} />
              </div>
            ))}
          </div>
        ) : !earnings || earnings.eventBreakdown.length === 0 ? (
          <div className="p-10 text-center" data-testid="empty-revenue-breakdown">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3"
              style={{ background: "var(--terra-pale)" }}
            >
              <Ticket className="w-6 h-6" style={{ color: "var(--terra)" }} />
            </div>
            <p className="text-sm font-semibold text-foreground">No paid ticket sales yet</p>
            <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--muted-warm)" }}>
              Revenue will appear here when members purchase tickets for paid events.
            </p>
          </div>
        ) : (
          <div>
            <div className="divide-y" style={{ borderColor: "var(--warm-border)" }}>
              {earnings.eventBreakdown.map(ev => {
                const isOpen = expandedEvents.has(ev.eventId);
                const dateStr = ev.startsAt
                  ? new Date(ev.startsAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                  : null;
                return (
                  <div key={ev.eventId} data-testid={`revenue-event-${ev.eventId}`}>
                    <button
                      onClick={() => toggleEvent(ev.eventId)}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-black/[0.02]"
                      data-testid={`toggle-event-${ev.eventId}`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] font-semibold truncate text-foreground">{ev.eventTitle}</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          {dateStr && <span className="text-[10px]" style={{ color: "var(--muted-warm)" }}>{dateStr}</span>}
                          <span
                            className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                            style={{ background: "var(--terra-pale)", color: "var(--terra)" }}
                          >
                            {ev.totalTicketsSold} ticket{ev.totalTicketsSold !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-bold text-foreground">{fmt(ev.totalRevenue)}</span>
                        {isOpen
                          ? <ChevronUp className="w-3.5 h-3.5" style={{ color: "var(--muted-warm)" }} />
                          : <ChevronDown className="w-3.5 h-3.5" style={{ color: "var(--muted-warm)" }} />}
                      </div>
                    </button>

                    {isOpen && (
                      <div
                        className="px-4 pb-3 space-y-1.5"
                        style={{ borderTop: "1px dashed var(--warm-border)", paddingTop: "10px" }}
                        data-testid={`breakdown-event-${ev.eventId}`}
                      >
                        {ev.ticketTypes.map((tt, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-[12px]"
                            data-testid={`ticket-type-${ev.eventId}-${idx}`}
                          >
                            <span className="font-medium text-foreground">{tt.name}</span>
                            <span style={{ color: "var(--muted-warm)" }}>
                              {fmt(tt.priceEach)} × {tt.count}
                              <span className="font-bold text-foreground ml-1.5">= {fmt(tt.subtotal)}</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Setup Wizard ─────────────────────────────────────────────────── */}
      <div
        className="rounded-[22px] overflow-hidden"
        style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
        data-testid="section-payout-setup"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3" style={{ borderBottom: "1px solid var(--warm-border)" }}>
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-xl flex items-center justify-center"
              style={{ background: payoutSetup?.payoutConfigured ? "rgba(22,163,74,0.12)" : "var(--terra-pale)" }}
            >
              <Banknote className="w-3.5 h-3.5" style={{ color: payoutSetup?.payoutConfigured ? "#16a34a" : "var(--terra)" }} />
            </div>
            <span className="text-sm font-bold text-foreground">Payout Account</span>
          </div>
          {payoutSetup?.payoutConfigured && (
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Active
            </span>
          )}
        </div>

        <div className="p-4">
          {/* Commission rate badge */}
          {earnings && (
            <div
              className="flex items-center gap-2 px-3 py-2 rounded-xl mb-3"
              style={{ background: "var(--cream)", border: "1.5px solid var(--warm-border)" }}
              data-testid="badge-commission-rate"
            >
              {earnings.commissionType === "fixed"
                ? <Tag className="w-3 h-3 shrink-0" style={{ color: "var(--terra)" }} />
                : <Percent className="w-3 h-3 shrink-0" style={{ color: "var(--terra)" }} />}
              <span className="text-[11px] font-semibold text-foreground">Platform rate:</span>
              <span className="text-[11px] font-bold" style={{ color: "var(--terra)" }}>{commissionLabel()}</span>
            </div>
          )}

          {/* Platform coming-soon notice */}
          <div
            className="flex items-start gap-2.5 p-3 rounded-xl mb-4"
            style={{ background: "rgba(255,255,255,0.04)", border: "1.5px solid rgba(255,255,255,0.08)" }}
          >
            <Sparkles className="w-3.5 h-3.5 text-[var(--terra)] shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-bold text-[var(--terra)] mb-0.5">Automatic payouts launching soon</div>
              <p className="text-[11px]" style={{ color: "var(--muted-warm)" }}>
                Save your details now so you're ready the moment payouts go live. Transfers happen automatically after each paid event.
              </p>
            </div>
          </div>

          {/* Existing account info */}
          {setupLoading ? (
            <div className="h-10 animate-pulse rounded-xl mb-3" style={{ background: "var(--cream)" }} />
          ) : payoutSetup?.payoutConfigured && !showPayoutForm ? (
            <div
              className="flex items-center gap-3 p-3 rounded-xl mb-3"
              style={{ background: "rgba(22,163,74,0.05)", border: "1px solid rgba(22,163,74,0.15)" }}
            >
              {payoutSetup.payoutMethod === "upi" ? (
                <>
                  <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold text-emerald-800">UPI</div>
                    <div className="text-[11px] font-mono" style={{ color: "var(--muted-warm)" }}>{payoutSetup.maskedUpiId ?? "••••"}</div>
                  </div>
                </>
              ) : (
                <>
                  <Banknote className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-emerald-800 truncate">{payoutSetup.bankAccountName}</div>
                    <div className="text-[11px] font-mono" style={{ color: "var(--muted-warm)" }}>
                      {payoutSetup.maskedAccountNumber}{payoutSetup.maskedIfsc ? ` · ${payoutSetup.maskedIfsc}` : ""}
                    </div>
                  </div>
                </>
              )}
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 ml-auto" />
            </div>
          ) : null}

          {/* Payout form */}
          {showPayoutForm ? (
            <div className="space-y-3" data-testid="form-payout-setup">
              {/* Method selector */}
              <div
                className="flex rounded-xl overflow-hidden"
                style={{ border: "1.5px solid var(--warm-border)" }}
              >
                <button
                  onClick={() => setPayoutMethod("bank")}
                  className="flex-1 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  style={payoutMethod === "bank"
                    ? { background: "var(--terra)", color: "#000" }
                    : { background: "var(--cream)", color: "var(--muted-warm)" }}
                  data-testid="button-payout-bank"
                >
                  <Banknote className="w-3.5 h-3.5" />
                  Bank Account
                </button>
                <button
                  onClick={() => setPayoutMethod("upi")}
                  className="flex-1 py-2.5 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                  style={payoutMethod === "upi"
                    ? { background: "var(--terra)", color: "#000" }
                    : { background: "var(--cream)", color: "var(--muted-warm)" }}
                  data-testid="button-payout-upi"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  UPI
                </button>
              </div>

              {payoutMethod === "bank" ? (
                <div className="space-y-2.5">
                  <input
                    value={bankAccountName}
                    onChange={e => setBankAccountName(e.target.value)}
                    placeholder="Account holder full name"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)] focus:ring-2 focus:ring-[var(--terra)]/20 transition-all"
                    data-testid="input-bank-account-name"
                  />
                  <input
                    value={bankAccountNumber}
                    onChange={e => setBankAccountNumber(e.target.value)}
                    placeholder="Bank account number"
                    type="tel"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)] focus:ring-2 focus:ring-[var(--terra)]/20 transition-all"
                    data-testid="input-bank-account-number"
                  />
                  <input
                    value={bankIfsc}
                    onChange={e => setBankIfsc(e.target.value.toUpperCase())}
                    placeholder="IFSC code (e.g. HDFC0001234)"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)] focus:ring-2 focus:ring-[var(--terra)]/20 transition-all"
                    data-testid="input-bank-ifsc"
                  />
                </div>
              ) : (
                <input
                  value={upiId}
                  onChange={e => setUpiId(e.target.value)}
                  placeholder="UPI ID (e.g. name@upi)"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm border-[1.5px] border-[var(--warm-border)] bg-[var(--cream)] focus:outline-none focus:border-[var(--terra)] focus:ring-2 focus:ring-[var(--terra)]/20 transition-all"
                  data-testid="input-upi-id"
                />
              )}

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => { setShowPayoutForm(false); }}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all"
                  style={{ background: "var(--cream)", color: "var(--muted-warm)", border: "1.5px solid var(--warm-border)" }}
                  data-testid="button-cancel-payout-form"
                >
                  Cancel
                </button>
                <button
                  onClick={() => savePayoutMutation.mutate()}
                  disabled={savePayoutMutation.isPending}
                  className="flex-1 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
                  style={{ background: "var(--terra)", color: "#000" }}
                  data-testid="button-save-payout"
                >
                  {savePayoutMutation.isPending
                    ? <><RefreshCw className="w-4 h-4 animate-spin" />Saving...</>
                    : <><Save className="w-4 h-4" />Save Details</>}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={() => {
                  setPayoutMethod(payoutSetup?.payoutMethod as "bank" | "upi" ?? "bank");
                  setShowPayoutForm(true);
                  setPayoutSkipped(false);
                }}
                className="w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
                style={{ background: "var(--terra)", color: "#000" }}
                data-testid="button-edit-payout"
              >
                {payoutSetup?.payoutConfigured ? (
                  <><Banknote className="w-4 h-4" />Update Payout Details</>
                ) : (
                  <><Wallet className="w-4 h-4" />Set Up Payout Account</>
                )}
              </button>

              {/* Skip for now — only show if not configured and not already dismissed */}
              {!payoutSetup?.payoutConfigured && !payoutSkipped && (
                <button
                  onClick={() => setPayoutSkipped(true)}
                  className="w-full py-2 text-xs font-semibold transition-all rounded-xl"
                  style={{ color: "var(--muted-warm)" }}
                  data-testid="button-skip-payout"
                >
                  Skip for now
                </button>
              )}

              {/* Show subtle CTA if skipped */}
              {payoutSkipped && !payoutSetup?.payoutConfigured && (
                <button
                  onClick={() => setPayoutSkipped(false)}
                  className="w-full py-2 text-xs font-semibold text-[var(--terra)] underline underline-offset-2 transition-all"
                  data-testid="button-undo-skip-payout"
                >
                  Set up payout later ↩
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Pending alert ─────────────────────────────────────────────────── */}
      {!payoutSetup?.payoutConfigured && ((earnings?.totalTransferred ?? 0) + (earnings?.totalPending ?? 0)) > 0 && (
        <div
          className="rounded-[18px] p-4 flex items-start gap-3"
          style={{ background: "rgba(245,158,11,0.06)", border: "1.5px solid rgba(245,158,11,0.3)" }}
          data-testid="banner-setup-payout"
        >
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-bold text-amber-800 mb-0.5">You have earnings — set up payout to receive them</div>
            <p className="text-xs text-amber-700">Add your bank account or UPI above to enable transfers when the payout system launches.</p>
          </div>
        </div>
      )}

      {/* ── Transaction History ───────────────────────────────────────────── */}
      <div
        className="rounded-[22px] overflow-hidden"
        style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
        data-testid="section-transaction-history"
      >
        {/* Section header */}
        <div className="flex items-center justify-between px-4 py-3.5" style={{ borderBottom: "1px solid var(--warm-border)" }}>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" style={{ color: "var(--terra)" }} />
            <h3 className="text-sm font-bold text-foreground">Transaction History</h3>
            {earnings && (
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: "var(--cream)", color: "var(--muted-warm)" }}>
                {earnings.totalTransactionCount} total
              </span>
            )}
          </div>
          {(earnings?.totalTransactionCount ?? 0) > 0 && (
            <button
              onClick={handleExportCSV}
              disabled={exportPending}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all disabled:opacity-50"
              style={{ background: "var(--cream)", border: "1.5px solid var(--warm-border)", color: "var(--terra)" }}
              data-testid="button-export-csv"
            >
              {exportPending
                ? <RefreshCw className="w-3 h-3 animate-spin" />
                : <Download className="w-3 h-3" />}
              Export CSV
            </button>
          )}
        </div>

        {/* Filter chips */}
        <div className="flex items-center gap-1.5 px-4 py-3 overflow-x-auto" data-testid="section-status-filters">
          {(["all", "transferred", "pending", "failed"] as const).map(s => {
            const count = earnings
              ? s === "all" ? earnings.totalTransactionCount
                : s === "transferred" ? earnings.totalTransferredCount
                : s === "pending" ? earnings.totalPendingCount
                : earnings.totalFailedCount
              : 0;
            return (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setTxPage(1); }}
                className="px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-all"
                style={statusFilter === s
                  ? { background: "var(--terra)", color: "#000" }
                  : { background: "var(--cream)", color: "var(--muted-warm)", border: "1.5px solid var(--warm-border)" }}
                data-testid={`filter-${s}`}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)} ({count})
              </button>
            );
          })}
        </div>

        {/* Summary row (page totals) */}
        {filteredTxs.length > 0 && (
          <div
            className="flex items-center justify-between px-4 py-2 text-[10px] font-bold"
            style={{ background: "var(--cream)", borderTop: "1px solid var(--warm-border)", borderBottom: "1px solid var(--warm-border)", color: "var(--muted-warm)" }}
          >
            <span>Page {txPage} of {txTotalPages || 1}</span>
            <div className="flex items-center gap-3">
              <span>Fee this page: {fmt(totalFee)}</span>
              <span className="text-foreground">You receive: {fmt(totalBase)}</span>
            </div>
          </div>
        )}

        {txLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: "var(--cream)" }} />
            ))}
          </div>
        ) : filteredTxs.length === 0 ? (
          <div className="p-10 text-center" data-testid="empty-transactions">
            <IndianRupee className="w-8 h-8 mx-auto mb-2 opacity-30" style={{ color: "var(--terra)" }} />
            <p className="text-sm" style={{ color: "var(--muted-warm)" }}>
              {statusFilter === "all" ? "No paid tickets sold yet." : `No ${statusFilter} transactions.`}
            </p>
          </div>
        ) : (
          <>
            <div className="divide-y" style={{ borderColor: "var(--warm-border)" }}>
              {filteredTxs.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-start justify-between gap-3 px-4 py-3.5"
                  data-testid={`tx-${tx.id}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold truncate text-foreground">
                      {tx.eventTitle || "Event"}
                    </div>
                    <div className="text-[10px] mt-0.5 flex items-center gap-1.5 flex-wrap" style={{ color: "var(--muted-warm)" }}>
                      <span>{new Date(tx.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                      {tx.ticketTypeName && (
                        <>
                          <CircleDot className="w-2 h-2 opacity-40" />
                          <span>{tx.ticketTypeName}</span>
                        </>
                      )}
                      <CircleDot className="w-2 h-2 opacity-40" />
                      <span className="font-mono">{tx.razorpayPaymentId.slice(-8)}</span>
                    </div>
                    <div className="mt-1.5">
                      <StatusBadge status={tx.status} />
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                    <div className="text-sm font-bold text-foreground">{fmt(tx.baseAmount)}</div>
                    <div className="text-[10px]" style={{ color: "var(--muted-warm)" }}>fee: {fmt(tx.platformFee)}</div>
                    <button
                      onClick={() => window.open(`/api/payments/receipt/${tx.id}`, "_blank")}
                      className="flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold transition-all hover:opacity-80"
                      style={{ background: "var(--cream)", border: "1px solid var(--warm-border)", color: "var(--muted-warm)" }}
                      data-testid={`button-receipt-${tx.id}`}
                      title="View receipt"
                    >
                      <FileText className="w-2.5 h-2.5" />
                      Receipt
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {txTotalPages > 1 && (
              <div
                className="flex items-center justify-between px-4 py-3"
                style={{ borderTop: "1px solid var(--warm-border)" }}
              >
                <button
                  onClick={() => setTxPage(p => Math.max(1, p - 1))}
                  disabled={txPage <= 1}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold disabled:opacity-40 transition-all"
                  style={{ background: "var(--cream)", border: "1.5px solid var(--warm-border)" }}
                  data-testid="button-tx-prev"
                >
                  <ChevronLeft className="w-3 h-3" /> Prev
                </button>
                <span className="text-[11px] font-semibold" style={{ color: "var(--muted-warm)" }}>
                  {txPage} / {txTotalPages}
                </span>
                <button
                  onClick={() => setTxPage(p => Math.min(txTotalPages, p + 1))}
                  disabled={txPage >= txTotalPages}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold disabled:opacity-40 transition-all"
                  style={{ background: "var(--cream)", border: "1.5px solid var(--warm-border)" }}
                  data-testid="button-tx-next"
                >
                  Next <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {!earningsLoading && !earnings && (
        <div
          className="rounded-[22px] p-10 text-center"
          style={{ background: "var(--warm-white)", border: "1.5px solid var(--warm-border)" }}
          data-testid="empty-transactions"
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3"
            style={{ background: "var(--terra-pale)" }}
          >
            <IndianRupee className="w-7 h-7" style={{ color: "var(--terra)" }} />
          </div>
          <p className="text-sm font-semibold text-foreground">No paid tickets sold yet</p>
          <p className="text-xs mt-1" style={{ color: "var(--muted-warm)" }}>
            Earnings will appear here when members book paid event tickets.
          </p>
        </div>
      )}
    </div>
  );
}
