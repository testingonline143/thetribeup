import { motion } from "framer-motion";
import { Search, UserCheck, CalendarCheck } from "lucide-react";

const STEPS = [
  {
    num: "01",
    icon: Search,
    title: "Browse",
    description: "Discover clubs and events happening in your city — filtered by hobby, neighbourhood, and vibe.",
  },
  {
    num: "02",
    icon: UserCheck,
    title: "Join",
    description: "Send a join request. Organisers approve within 24 hours and welcome you to the WhatsApp group.",
  },
  {
    num: "03",
    icon: CalendarCheck,
    title: "Show Up",
    description: "Attend the next meetup, make real friends, and finally live that hobby life you've been planning.",
  },
];

export function LandingHowItWorks() {
  return (
    <section
      className="py-20 sm:py-28"
      style={{ background: "#000000", borderTop: "1px solid rgba(255,255,255,0.06)" }}
      data-testid="section-how-it-works"
    >
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-16"
        >
          <div
            className="text-[11px] font-bold tracking-widest uppercase mb-3"
            style={{ color: "rgba(255,255,255,0.35)" }}
          >
            Simple by design
          </div>
          <h2
            className="font-display font-extrabold"
            style={{ fontSize: "clamp(28px, 4vw, 44px)", color: "#FFFFFF", letterSpacing: "-0.5px" }}
            data-testid="text-how-heading"
          >
            Three steps. That's it.
          </h2>
        </motion.div>

        <div className="relative">
          <div
            className="hidden sm:block absolute top-[56px] left-[calc(16.66%+28px)] right-[calc(16.66%+28px)] h-px"
            style={{ background: "linear-gradient(to right, rgba(255,255,255,0.06), rgba(255,255,255,0.18), rgba(255,255,255,0.06))" }}
            aria-hidden="true"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-6">
            {STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 28 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.5, delay: i * 0.15 }}
                  className="flex flex-col items-center text-center relative"
                  data-testid={`card-step-${step.num}`}
                >
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center mb-6 relative z-10"
                    style={{
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.12)",
                    }}
                  >
                    <Icon style={{ width: 22, height: 22, color: "#FFFFFF" }} strokeWidth={1.8} />
                  </div>

                  <div
                    className="font-mono text-[11px] font-bold mb-3 tracking-widest"
                    style={{ color: "rgba(255,255,255,0.3)" }}
                  >
                    STEP {step.num}
                  </div>

                  <div
                    className="font-display font-black text-2xl mb-3 leading-tight"
                    style={{ color: "#FFFFFF" }}
                  >
                    {step.title}
                  </div>

                  <p
                    className="text-[14px] leading-relaxed max-w-[220px] mx-auto"
                    style={{ color: "rgba(255,255,255,0.38)" }}
                  >
                    {step.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
