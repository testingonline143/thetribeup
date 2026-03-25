import { motion } from "framer-motion";
import { Mountain, Camera, Bike, BookOpen, Dumbbell, Music, ChefHat, Palette } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";

const BENTO_ITEMS = [
  {
    icon: Mountain,
    label: "Trekking",
    desc: "Weekend hikes, trail runs & summit chases",
    clubs: "34",
    gradient: "linear-gradient(135deg, #052e16 0%, #14532d 60%, #166534 100%)",
    accent: "#34d399",
    span: "col-span-2 sm:col-span-1 row-span-2",
    textSize: "text-2xl sm:text-3xl",
  },
  {
    icon: Camera,
    label: "Photography",
    desc: "Street, portrait & nature shoots",
    clubs: "28",
    gradient: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
    accent: "#60a5fa",
    span: "col-span-2 sm:col-span-1",
    textSize: "text-xl",
  },
  {
    icon: Bike,
    label: "Cycling",
    desc: "Early morning rides & long-distance tours",
    clubs: "22",
    gradient: "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 100%)",
    accent: "#a78bfa",
    span: "col-span-2 sm:col-span-1",
    textSize: "text-xl",
  },
  {
    icon: BookOpen,
    label: "Books",
    desc: "Monthly reads, lit discussions & author talks",
    clubs: "19",
    gradient: "linear-gradient(135deg, #1c0a00 0%, #7c2d12 100%)",
    accent: "#fb923c",
    span: "col-span-2 sm:col-span-2",
    textSize: "text-2xl",
  },
  {
    icon: Dumbbell,
    label: "Fitness",
    desc: "Group workouts & accountability crews",
    clubs: "31",
    gradient: "linear-gradient(135deg, #022c22 0%, #065f46 100%)",
    accent: "#10b981",
    span: "col-span-2 sm:col-span-1",
    textSize: "text-xl",
  },
  {
    icon: Music,
    label: "Music",
    desc: "Jam sessions, concerts & open mics",
    clubs: "17",
    gradient: "linear-gradient(135deg, #27272a 0%, #3f3f46 100%)",
    accent: "#f472b6",
    span: "col-span-2 sm:col-span-1",
    textSize: "text-xl",
  },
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
      style={{ background: "#050505" }}
      data-testid="section-bento"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div
            className="text-[11px] font-bold tracking-widest uppercase mb-3"
            style={{ color: "rgba(96,165,250,0.8)" }}
          >
            Browse by category
          </div>
          <h2
            className="font-display font-extrabold"
            style={{ fontSize: "clamp(26px, 4vw, 40px)", color: "#FAFAFA", letterSpacing: "-0.5px" }}
            data-testid="text-bento-heading"
          >
            Clubs for every kind of person
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 auto-rows-[160px] sm:auto-rows-[180px]">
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
                  transition: "box-shadow 0.2s ease, transform 0.2s ease",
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
                      className={`font-display font-black leading-tight mb-1 ${item.textSize}`}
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
                    className="inline-flex items-center gap-1 text-[11px] font-bold"
                    style={{ color: item.accent }}
                  >
                    {item.clubs} clubs active
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
