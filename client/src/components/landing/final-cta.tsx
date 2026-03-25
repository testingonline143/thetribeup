import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";
import { ArrowRight, Sparkles } from "lucide-react";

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
      className="py-20 sm:py-32 relative overflow-hidden"
      style={{ background: "#050505" }}
      data-testid="section-final-cta"
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(124,58,237,0.12) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />
      <div
        className="absolute pointer-events-none"
        style={{
          width: 500, height: 500,
          top: "50%", left: "50%",
          transform: "translate(-50%,-50%)",
          background: "radial-gradient(ellipse, rgba(249,115,22,0.08) 0%, transparent 70%)",
          filter: "blur(40px)",
        }}
        aria-hidden="true"
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8 text-[11px] font-bold tracking-widest uppercase"
          style={{
            background: "rgba(167,139,250,0.1)",
            border: "1px solid rgba(167,139,250,0.25)",
            color: "#a78bfa",
          }}
        >
          <Sparkles style={{ width: 12, height: 12 }} />
          Free to join. Always.
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="font-display font-black leading-[1.05] mb-6"
          style={{ fontSize: "clamp(36px, 6vw, 68px)", letterSpacing: "-1px" }}
          data-testid="text-final-cta-heading"
        >
          <span style={{ color: "#FAFAFA" }}>Ready to find</span>
          <br />
          <span
            style={{
              background: "linear-gradient(135deg, #a78bfa 0%, #60a5fa 50%, #34d399 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            your tribe?
          </span>
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="text-[15px] sm:text-base leading-relaxed mb-10 max-w-[480px] mx-auto"
          style={{ color: "rgba(255,255,255,0.45)" }}
        >
          Thousands of people in your city are already doing the things you love. Come find them.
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
              background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
              color: "white",
              boxShadow: "0 4px 32px rgba(124,58,237,0.4)",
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
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "rgba(255,255,255,0.8)",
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
