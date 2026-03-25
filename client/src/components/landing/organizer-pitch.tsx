import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";
import { ArrowRight, Users, CalendarDays, TrendingUp, CheckCircle2 } from "lucide-react";

const PERKS = [
  "Club page with your own URL",
  "Member management & approvals",
  "Host events with paid tickets",
  "Earnings dashboard & payouts",
];

function MockDashboard() {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: "#111111",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
      }}
    >
      <div
        className="px-5 py-4 flex items-center gap-2"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        <div className="flex gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#ff5f57" }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#ffbd2e" }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#28c840" }} />
        </div>
        <span className="text-[11px] font-medium ml-2" style={{ color: "rgba(255,255,255,0.3)" }}>
          Hyderabad Trekkers · Dashboard
        </span>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Users,       val: "234",     label: "Members",  color: "#a78bfa" },
            { icon: CalendarDays,val: "12",      label: "Events",   color: "#60a5fa" },
            { icon: TrendingUp,  val: "₹48,200", label: "Earnings", color: "#34d399" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-xl p-3 text-center"
                style={{ background: `${item.color}10`, border: `1px solid ${item.color}20` }}
              >
                <Icon style={{ width: 14, height: 14, color: item.color, margin: "0 auto 4px" }} />
                <div className="font-black text-sm" style={{ color: "#FAFAFA" }}>{item.val}</div>
                <div className="text-[9px] font-medium" style={{ color: "rgba(255,255,255,0.35)" }}>{item.label}</div>
              </div>
            );
          })}
        </div>

        <div
          className="rounded-xl p-4"
          style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="text-[11px] font-bold mb-3" style={{ color: "rgba(255,255,255,0.5)" }}>
            Recent Join Requests
          </div>
          {["Priya K.", "Arjun R.", "Sneha M."].map((name, i) => (
            <div key={name} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={{ background: ["#a78bfa20", "#60a5fa20", "#34d39920"][i], color: ["#a78bfa", "#60a5fa", "#34d399"][i] }}
                >
                  {name[0]}
                </div>
                <span className="text-[12px]" style={{ color: "rgba(255,255,255,0.7)" }}>{name}</span>
              </div>
              <div className="flex gap-1.5">
                <span
                  className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: "rgba(52,211,153,0.15)", color: "#34d399", border: "1px solid rgba(52,211,153,0.2)" }}
                  data-testid="badge-mock-approve"
                >
                  Approve
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LandingOrganizerPitch() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { login } = useLogin();

  function handleCreate() {
    if (user) navigate("/create");
    else login("/create");
  }

  return (
    <section
      className="py-20 sm:py-28"
      style={{ background: "#050505" }}
      data-testid="section-organizer"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
          >
            <div
              className="text-[11px] font-bold tracking-widest uppercase mb-4"
              style={{ color: "rgba(251,146,60,0.8)" }}
            >
              For Organizers
            </div>
            <h2
              className="font-display font-black leading-[1.1] mb-5"
              style={{ fontSize: "clamp(28px, 4vw, 44px)", color: "#FAFAFA", letterSpacing: "-0.5px" }}
              data-testid="text-organizer-heading"
            >
              Got a hobby tribe?{" "}
              <span
                style={{
                  background: "linear-gradient(135deg, #fb923c, #f472b6)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                }}
              >
                Bring them here.
              </span>
            </h2>
            <p
              className="text-[15px] leading-relaxed mb-8"
              style={{ color: "rgba(255,255,255,0.45)" }}
            >
              Create your club page in minutes. Manage members, host paid events, and grow your community — all in one place. Free to start.
            </p>

            <ul className="space-y-3 mb-10">
              {PERKS.map((perk) => (
                <li key={perk} className="flex items-center gap-3">
                  <CheckCircle2 style={{ width: 16, height: 16, color: "#34d399", flexShrink: 0 }} />
                  <span className="text-[14px]" style={{ color: "rgba(255,255,255,0.65)" }}>{perk}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={handleCreate}
              className="group inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold transition-all duration-200"
              style={{
                background: "linear-gradient(135deg, #f97316, #ec4899)",
                color: "white",
                boxShadow: "0 4px 24px rgba(249,115,22,0.35)",
              }}
              data-testid="button-create-club-cta"
            >
              Create My Club — It's Free
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="relative"
          >
            <div
              className="absolute -inset-4 rounded-3xl pointer-events-none"
              style={{ background: "radial-gradient(ellipse, rgba(251,146,60,0.08) 0%, transparent 70%)" }}
              aria-hidden="true"
            />
            <MockDashboard />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
