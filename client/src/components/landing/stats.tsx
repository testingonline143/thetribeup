import { motion } from "framer-motion";
import { Star, MapPin, Users, Sparkles } from "lucide-react";

const BENEFITS = [
  {
    icon: Star,
    color: "#facc15",
    label: "Founding Member status",
    desc: "Early members shape the culture, the vibe, and the rules of every club they join. That's not something you can buy later.",
  },
  {
    icon: MapPin,
    color: "#a78bfa",
    label: "First in your city",
    desc: "Most Indian cities have zero hobby clubs online. Whoever joins first owns that identity. Be that person.",
  },
  {
    icon: Users,
    color: "#34d399",
    label: "Real humans. Real meetups.",
    desc: "No algorithm, no infinite scroll. Just a group chat, a time, and a place you'll actually look forward to.",
  },
  {
    icon: Sparkles,
    color: "#60a5fa",
    label: "Free forever for members",
    desc: "Members never pay to join. No subscription, no paywall — the club organizer handles costs if any arise.",
  },
];

export function LandingStats() {
  return (
    <section
      className="py-16 sm:py-20"
      style={{ background: "#000000" }}
      data-testid="section-stats"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] font-bold tracking-widest uppercase mb-4"
            style={{
              background: "rgba(250,204,21,0.08)",
              border: "1px solid rgba(250,204,21,0.2)",
              color: "#facc15",
            }}
            data-testid="badge-early-access"
          >
            <Star className="w-3 h-3" />
            Early Access — Limited cities live
          </div>
          <h2
            className="font-display font-extrabold"
            style={{
              fontSize: "clamp(26px, 4vw, 38px)",
              color: "#FAFAFA",
              letterSpacing: "-0.5px",
            }}
            data-testid="text-stats-heading"
          >
            Why join now, not later?
          </h2>
          <p
            className="mt-3 text-[14px] max-w-lg mx-auto"
            style={{ color: "rgba(255,255,255,0.4)" }}
          >
            We're intentionally small. The founding members of every club define its identity — that slot disappears once they're full.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {BENEFITS.map((b, i) => {
            const Icon = b.icon;
            return (
              <motion.div
                key={b.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className="flex gap-4 p-5 rounded-2xl"
                style={{
                  background: "#0f0f0f",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
                data-testid={`card-benefit-${i}`}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background: `${b.color}15`, border: `1px solid ${b.color}28` }}
                >
                  <Icon style={{ width: 18, height: 18, color: b.color }} />
                </div>
                <div>
                  <div
                    className="text-[14px] font-bold mb-1"
                    style={{ color: "#FAFAFA" }}
                    data-testid={`text-benefit-label-${i}`}
                  >
                    {b.label}
                  </div>
                  <div
                    className="text-[13px] leading-relaxed"
                    style={{ color: "rgba(255,255,255,0.42)" }}
                    data-testid={`text-benefit-desc-${i}`}
                  >
                    {b.desc}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
