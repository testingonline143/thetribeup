import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";
import { ArrowRight, Users, CalendarDays, TrendingUp, CheckCircle2 } from "lucide-react";

const AMBER = "#E8A020";
const TEXT = "#F5EDD8";
const BG = "#140F0A";
const SURFACE = "#1E1710";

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
        background: SURFACE,
        border: "1px solid rgba(200,155,80,0.12)",
        boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
      }}
    >
      <div
        className="px-5 py-4 flex items-center gap-2"
        style={{ borderBottom: "1px solid rgba(200,155,80,0.08)" }}
      >
        <div
          className="w-2 h-2 rounded-full"
          style={{ background: "rgba(232,160,32,0.4)" }}
        />
        <span className="text-[11px] font-medium ml-2" style={{ color: "rgba(245,237,216,0.3)" }}>
          Tirupati Trekkers · Dashboard
        </span>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Users,        val: "48",     label: "Members",  },
            { icon: CalendarDays, val: "6",      label: "Events",   },
            { icon: TrendingUp,   val: "₹8,400", label: "Earnings", },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded-xl p-3 text-center"
                style={{ background: "rgba(232,160,32,0.06)", border: "1px solid rgba(232,160,32,0.12)" }}
              >
                <Icon style={{ width: 14, height: 14, color: AMBER, margin: "0 auto 4px" }} />
                <div className="font-black text-sm" style={{ color: TEXT }}>{item.val}</div>
                <div className="text-[9px] font-medium" style={{ color: "rgba(245,237,216,0.35)" }}>{item.label}</div>
              </div>
            );
          })}
        </div>

        <div
          className="rounded-xl p-4"
          style={{ background: "rgba(245,237,216,0.02)", border: "1px solid rgba(200,155,80,0.08)" }}
        >
          <div className="text-[11px] font-bold mb-3" style={{ color: "rgba(245,237,216,0.4)" }}>
            Recent Join Requests
          </div>
          {["Priya K.", "Arjun R.", "Sneha M."].map((name) => (
            <div key={name} className="flex items-center justify-between py-2">
              <div className="flex items-center gap-2">
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={{ background: "rgba(232,160,32,0.12)", color: AMBER }}
                >
                  {name[0]}
                </div>
                <span className="text-[12px]" style={{ color: "rgba(245,237,216,0.65)" }}>{name}</span>
              </div>
              <span
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: "rgba(232,160,32,0.1)", color: AMBER, border: "1px solid rgba(232,160,32,0.2)" }}
                data-testid="badge-mock-approve"
              >
                Approve
              </span>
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
      style={{ background: BG, borderTop: "1px solid rgba(200,155,80,0.08)" }}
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
              style={{ color: "rgba(232,160,32,0.65)" }}
            >
              For Organizers
            </div>
            <h2
              className="font-display font-black leading-[1.1] mb-5"
              style={{ fontSize: "clamp(28px, 4vw, 44px)", color: TEXT, letterSpacing: "-0.5px" }}
              data-testid="text-organizer-heading"
            >
              Got a hobby tribe?{" "}
              <span style={{ color: AMBER }}>Bring them here.</span>
            </h2>
            <p
              className="text-[15px] leading-relaxed mb-8"
              style={{ color: "rgba(245,237,216,0.45)" }}
            >
              Create your club page in minutes. Manage members, host paid events, and grow your community — all in one place. Free to start.
            </p>

            <ul className="space-y-3 mb-10">
              {PERKS.map((perk) => (
                <li key={perk} className="flex items-center gap-3">
                  <CheckCircle2 style={{ width: 16, height: 16, color: AMBER, flexShrink: 0 }} />
                  <span className="text-[14px]" style={{ color: "rgba(245,237,216,0.6)" }}>{perk}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={handleCreate}
              className="group inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold transition-all duration-200 cursor-pointer"
              style={{
                background: AMBER,
                color: "#0F0C09",
                boxShadow: "0 4px 20px rgba(232,160,32,0.25)",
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
              style={{ background: "radial-gradient(ellipse, rgba(232,160,32,0.05) 0%, transparent 70%)" }}
              aria-hidden="true"
            />
            <MockDashboard />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
