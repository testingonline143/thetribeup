import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Users, Building2, MapPin, Calendar } from "lucide-react";

const STATS = [
  { icon: Building2, value: 200,  suffix: "+", label: "Active Clubs",    color: "#a78bfa" },
  { icon: MapPin,    value: 20,   suffix: "+", label: "Indian Cities",   color: "#60a5fa" },
  { icon: Users,     value: 5000, suffix: "+", label: "Members",         color: "#34d399" },
  { icon: Calendar,  value: 1000, suffix: "+", label: "Events Hosted",   color: "#fb923c" },
];

function useCountUp(target: number, isVisible: boolean, duration = 1400) {
  const [count, setCount] = useState(0);
  const rafRef = useRef<number>(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isVisible) return;
    startRef.current = null;

    function tick(ts: number) {
      if (startRef.current === null) startRef.current = ts;
      const progress = Math.min((ts - startRef.current) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(target * eased));
      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isVisible, target, duration]);

  return count;
}

function StatItem({
  stat,
  index,
  isVisible,
}: {
  stat: (typeof STATS)[number];
  index: number;
  isVisible: boolean;
}) {
  const Icon = stat.icon;
  const count = useCountUp(stat.value, isVisible, 1200 + index * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, delay: index * 0.1 }}
      className="flex flex-col items-center text-center px-4 py-2"
      data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
        style={{ background: `${stat.color}18`, border: `1px solid ${stat.color}30` }}
      >
        <Icon style={{ width: 18, height: 18, color: stat.color }} strokeWidth={1.8} />
      </div>
      <div
        className="font-display font-black tabular-nums leading-none mb-1"
        style={{ fontSize: "clamp(28px, 4vw, 44px)", color: "#FAFAFA" }}
        data-testid={`stat-value-${stat.label.toLowerCase().replace(/\s+/g, "-")}`}
      >
        {count.toLocaleString("en-IN")}{stat.suffix}
      </div>
      <div
        className="text-[12px] font-medium tracking-wide uppercase"
        style={{ color: "rgba(255,255,255,0.35)", letterSpacing: "0.08em" }}
      >
        {stat.label}
      </div>
    </motion.div>
  );
}

export function LandingStats() {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setIsVisible(true); obs.disconnect(); } },
      { threshold: 0.3 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className="py-10 relative overflow-hidden"
      style={{ background: "#0a0a0a", borderTop: "1px solid rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}
      data-testid="section-stats"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-0 sm:divide-x sm:divide-white/[0.06]">
          {STATS.map((stat, i) => (
            <StatItem key={stat.label} stat={stat} index={i} isVisible={isVisible} />
          ))}
        </div>
      </div>
    </section>
  );
}
