import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";
import { ArrowRight } from "lucide-react";

const AMBER = "#E8A020";
const TEXT = "#F5EDD8";

export function LandingFinalCta() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { login } = useLogin();

  function handleExplore() {
    if (user) navigate(user.quizCompleted ? "/explore" : "/onboarding");
    else { sessionStorage.setItem("redirectAfterAuth", "/onboarding"); login("/onboarding"); }
  }

  function handleCreate() {
    if (user) navigate("/create");
    else login("/create");
  }

  return (
    <section
      className="py-24 sm:py-36 relative overflow-hidden"
      style={{ background: "#0F0C09", borderTop: "1px solid rgba(200,155,80,0.08)" }}
      data-testid="section-final-cta"
    >
      {/* Warm amber radial glow from center */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 70% 50% at 50% 60%, rgba(232,160,32,0.07) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center relative z-10">
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5 }}
          className="text-[11px] font-bold tracking-widest uppercase mb-6"
          style={{ color: "rgba(232,160,32,0.6)" }}
        >
          Free to join · Always
        </motion.p>

        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="font-mono leading-[0.92] tracking-wider mb-8"
          style={{ fontSize: "clamp(54px, 11vw, 110px)", color: TEXT }}
          data-testid="text-final-cta-heading"
          aria-label="Your tribe is waiting."
        >
          YOUR TRIBE<br />
          <span style={{ color: AMBER }}>IS WAITING.</span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="text-[15px] sm:text-base leading-relaxed mb-10 max-w-[420px] mx-auto"
          style={{ color: "rgba(245,237,216,0.45)" }}
        >
          People in your city are already doing the things you love. Come find them.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3"
        >
          <button
            onClick={handleExplore}
            className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 text-sm font-bold transition-all duration-200"
            style={{
              background: AMBER,
              color: "#0F0C09",
              boxShadow: "0 4px 28px rgba(232,160,32,0.3)",
            }}
            data-testid="button-final-explore"
          >
            Explore Clubs
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button
            onClick={handleCreate}
            className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 text-sm font-bold transition-all duration-200"
            style={{
              background: "transparent",
              border: "1px solid rgba(245,237,216,0.14)",
              color: "rgba(245,237,216,0.65)",
            }}
            data-testid="button-final-create"
          >
            Start a Club Free
          </button>
        </motion.div>
      </div>
    </section>
  );
}
