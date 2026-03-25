import { motion } from "framer-motion";
import { Mountain, Camera, Bike, BookOpen, Dumbbell, Music, ChefHat, Palette, Gamepad2, Flower2 } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";

const BENTO_ITEMS = [
  {
    icon: Mountain,
    label: "Trekking",
    desc: "Weekend hikes, trail runs & summit chases",
    gradient: "linear-gradient(135deg, #052e16 0%, #14532d 60%, #166534 100%)",
    accent: "#34d399",
    span: "col-span-1 row-span-2",
  },
  {
    icon: Camera,
    label: "Photography",
    desc: "Street, portrait & nature shoots",
    gradient: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
    accent: "#60a5fa",
    span: "col-span-1",
  },
  {
    icon: Bike,
    label: "Cycling",
    desc: "Early morning rides & long-distance tours",
    gradient: "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 100%)",
    accent: "#a78bfa",
    span: "col-span-1",
  },
  {
    icon: BookOpen,
    label: "Books",
    desc: "Monthly reads, lit discussions & author talks",
    gradient: "linear-gradient(135deg, #1c0a00 0%, #7c2d12 100%)",
    accent: "#fb923c",
    span: "col-span-2",
  },
  {
    icon: Dumbbell,
    label: "Fitness",
    desc: "Group workouts & accountability crews",
    gradient: "linear-gradient(135deg, #022c22 0%, #065f46 100%)",
    accent: "#10b981",
    span: "col-span-1",
  },
  {
    icon: Music,
    label: "Music",
    desc: "Jam sessions, concerts & open mics",
    gradient: "linear-gradient(135deg, #27272a 0%, #3f3f46 100%)",
    accent: "#f472b6",
    span: "col-span-1",
  },
];

const SCROLL_ITEMS = [
  { icon: Mountain,  label: "Trekking",     accent: "#34d399", gradient: "linear-gradient(135deg, #052e16, #166534)" },
  { icon: Camera,    label: "Photography",  accent: "#60a5fa", gradient: "linear-gradient(135deg, #0f172a, #1e3a8a)" },
  { icon: Bike,      label: "Cycling",      accent: "#a78bfa", gradient: "linear-gradient(135deg, #1e1b4b, #4c1d95)" },
  { icon: BookOpen,  label: "Books",        accent: "#fb923c", gradient: "linear-gradient(135deg, #1c0a00, #7c2d12)" },
  { icon: Dumbbell,  label: "Fitness",      accent: "#10b981", gradient: "linear-gradient(135deg, #022c22, #065f46)" },
  { icon: Music,     label: "Music",        accent: "#f472b6", gradient: "linear-gradient(135deg, #27272a, #3f3f46)" },
  { icon: ChefHat,   label: "Cooking",      accent: "#fbbf24", gradient: "linear-gradient(135deg, #1c1400, #78350f)" },
  { icon: Palette,   label: "Art",          accent: "#c084fc", gradient: "linear-gradient(135deg, #1a0030, #6b21a8)" },
  { icon: Gamepad2,  label: "Gaming",       accent: "#38bdf8", gradient: "linear-gradient(135deg, #0c1a2e, #075985)" },
  { icon: Flower2,   label: "Yoga",         accent: "#4ade80", gradient: "linear-gradient(135deg, #011c0a, #14532d)" },
];

export function LandingBento() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { login } = useLogin();

  function handleClick(category: string) {
    const dest = `/explore?category=${encodeURIComponent(category)}`;
    if (user) navigate(dest);
    else login(dest);
  }

  return (
    <section
      className="py-16 sm:py-24"
      style={{ background: "#140F0A", borderTop: "1px solid rgba(200,155,80,0.08)" }}
      data-testid="section-bento"
    >
      <div className="max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10 px-4 sm:px-6"
        >
          <div
            className="text-[11px] font-bold tracking-widest uppercase mb-3"
            style={{ color: "rgba(232,160,32,0.65)" }}
          >
            Browse by category
          </div>
          <h2
            className="font-display font-extrabold"
            style={{ fontSize: "clamp(26px, 4vw, 40px)", color: "#F5EDD8", letterSpacing: "-0.5px" }}
            data-testid="text-bento-heading"
          >
            Clubs for every kind of person
          </h2>
        </motion.div>

        {/* Mobile: horizontal scroll strip */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="sm:hidden overflow-x-auto pb-4"
          style={{ scrollbarWidth: "none" }}
          data-testid="scroll-bento-mobile"
        >
          <div className="flex gap-3 px-4" style={{ width: "max-content" }}>
            {SCROLL_ITEMS.map((item, i) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  onClick={() => handleClick(item.label)}
                  className="flex flex-col items-start p-4 rounded-2xl shrink-0 transition-all duration-200 active:scale-95"
                  style={{
                    width: 130,
                    height: 130,
                    background: item.gradient,
                    border: `1px solid ${item.accent}22`,
                  }}
                  data-testid={`card-bento-mobile-${item.label.toLowerCase()}`}
                >
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center mb-auto"
                    style={{ background: `${item.accent}20`, border: `1px solid ${item.accent}30` }}
                  >
                    <Icon style={{ width: 16, height: 16, color: item.accent }} strokeWidth={1.8} />
                  </div>
                  <div>
                    <div
                      className="text-[14px] font-bold leading-tight"
                      style={{ color: "#FAFAFA" }}
                    >
                      {item.label}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Desktop: asymmetric bento grid */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="hidden sm:grid sm:grid-cols-3 gap-4 px-6 auto-rows-[180px]"
          data-testid="grid-bento-desktop"
        >
          {BENTO_ITEMS.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.button
                key={item.label}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.1 }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
                whileHover={{ scale: 1.02, y: -2 }}
                onClick={() => handleClick(item.label)}
                className={`${item.span} relative overflow-hidden rounded-2xl p-5 text-left cursor-pointer group`}
                style={{
                  background: item.gradient,
                  border: `1px solid ${item.accent}22`,
                  boxShadow: `0 4px 24px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.04)`,
                }}
                data-testid={`card-bento-${item.label.toLowerCase()}`}
              >
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                  style={{ background: `radial-gradient(ellipse at 50% 0%, ${item.accent}18 0%, transparent 70%)` }}
                />
                <div className="relative z-10 h-full flex flex-col justify-between">
                  <div>
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                      style={{ background: `${item.accent}20`, border: `1px solid ${item.accent}30` }}
                    >
                      <Icon style={{ width: 18, height: 18, color: item.accent }} strokeWidth={1.8} />
                    </div>
                    <div
                      className="font-display font-black leading-tight mb-1 text-xl"
                      style={{ color: "#FAFAFA" }}
                    >
                      {item.label}
                    </div>
                    <p
                      className="text-[12px] leading-relaxed line-clamp-2"
                      style={{ color: "rgba(255,255,255,0.4)" }}
                    >
                      {item.desc}
                    </p>
                  </div>
                  <div
                    className="inline-flex items-center gap-1 text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                    style={{ color: item.accent }}
                  >
                    Explore →
                  </div>
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
