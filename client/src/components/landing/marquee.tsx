import { motion } from "framer-motion";
import { CATEGORY_EMOJI } from "@shared/schema";

const ROW1 = ["Trekking", "Photography", "Cycling", "Books", "Fitness", "Art", "Music", "Gaming", "Cooking", "Yoga"];
const ROW2 = ["Dance", "Football", "Cricket", "Chess", "Poetry", "Astronomy", "Pottery", "Running", "Swimming", "Theatre"];

function Pill({ label }: { label: string }) {
  const emoji = CATEGORY_EMOJI[label] ?? "✨";
  return (
    <span
      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold shrink-0 mx-2"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.1)",
        color: "rgba(255,255,255,0.5)",
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ fontSize: 16 }}>{emoji}</span>
      {label}
    </span>
  );
}

function MarqueeRow({ items, direction, speed }: { items: string[]; direction: "left" | "right"; speed?: number }) {
  const doubled = [...items, ...items];
  const cls = direction === "left" ? "animate-marquee-left" : "animate-marquee-right";
  const spd = speed ?? 35;

  return (
    <div
      className="overflow-hidden"
      style={{ maskImage: "linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)" }}
    >
      <div className={`flex ${cls}`} style={{ animationDuration: `${spd}s` }}>
        {doubled.map((label, i) => (
          <Pill key={`${label}-${i}`} label={label} />
        ))}
      </div>
    </div>
  );
}

export function LandingMarquee() {
  return (
    <section
      className="py-12 overflow-hidden"
      style={{ background: "#000000", borderTop: "1px solid rgba(255,255,255,0.06)" }}
      data-testid="section-marquee"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.5 }}
        className="max-w-5xl mx-auto px-4 sm:px-6 text-center mb-8"
      >
        <div
          className="text-[11px] font-bold tracking-widest uppercase mb-3"
          style={{ color: "rgba(255,255,255,0.3)" }}
        >
          Every Hobby, Every City
        </div>
        <h2
          className="font-display font-extrabold"
          style={{ fontSize: "clamp(24px, 4vw, 36px)", color: "#FFFFFF", letterSpacing: "-0.5px" }}
          data-testid="text-marquee-heading"
        >
          What's your thing?
        </h2>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="flex flex-col gap-3"
      >
        <MarqueeRow items={ROW1} direction="left"  speed={40} />
        <MarqueeRow items={ROW2} direction="right" speed={36} />
      </motion.div>
    </section>
  );
}
