import { motion } from "framer-motion";
import { CATEGORY_EMOJI } from "@shared/schema";

const BG = "#0F0C09";
const TEXT = "#F5EDD8";

const WARM_PILL_COLORS = [
  "#E8A020", "#C4501A", "#A07840", "#5A8A52",
  "#4A7A90", "#7A5EA0", "#C47840", "#608C70",
  "#9A6040", "#5080A0",
];

const ROW1 = ["Trekking", "Photography", "Cycling", "Books", "Fitness", "Art", "Music", "Gaming", "Cooking", "Yoga"];
const ROW2 = ["Dance", "Football", "Cricket", "Chess", "Poetry", "Astronomy", "Pottery", "Running", "Swimming", "Theatre"];

function Pill({ label, index }: { label: string; index: number }) {
  const emoji = CATEGORY_EMOJI[label] ?? "✨";
  const color = WARM_PILL_COLORS[index % WARM_PILL_COLORS.length];
  return (
    <span
      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold shrink-0 mx-2"
      style={{
        background: `${color}14`,
        border: `1px solid ${color}28`,
        color: `${color}cc`,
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
      <div
        className={`flex ${cls}`}
        style={{ animationDuration: `${spd}s` }}
      >
        {doubled.map((label, i) => (
          <Pill key={`${label}-${i}`} label={label} index={i} />
        ))}
      </div>
    </div>
  );
}

export function LandingMarquee() {
  return (
    <section
      className="py-12 overflow-hidden"
      style={{ background: BG, borderTop: "1px solid rgba(200,155,80,0.08)" }}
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
          style={{ color: "rgba(232,160,32,0.6)" }}
        >
          Every Hobby, Every City
        </div>
        <h2
          className="font-display font-extrabold"
          style={{ fontSize: "clamp(24px, 4vw, 36px)", color: TEXT, letterSpacing: "-0.5px" }}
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
