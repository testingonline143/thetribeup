import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { Mountain, BookOpen, Bike, Camera, Dumbbell, Palette, Music, Gamepad2, ChefHat, MapPin } from "lucide-react";
import { CITIES } from "@shared/schema";
import { useQuery } from "@tanstack/react-query";
import type { PlatformCity } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";

const FLOATING_ICONS = [
  { Icon: Mountain, label: "Trekking" },
  { Icon: BookOpen, label: "Books" },
  { Icon: Bike, label: "Cycling" },
  { Icon: Camera, label: "Photography" },
  { Icon: Dumbbell, label: "Fitness" },
  { Icon: Palette, label: "Art" },
  { Icon: Music, label: "Music" },
  { Icon: Gamepad2, label: "Gaming" },
  { Icon: ChefHat, label: "Cooking" },
];

const ICON_POSITIONS = [
  { top: "8%", left: "5%", size: 28, delay: 0 },
  { top: "15%", right: "8%", size: 32, delay: 0.5 },
  { top: "35%", left: "3%", size: 24, delay: 1.2 },
  { top: "55%", right: "5%", size: 30, delay: 0.8 },
  { top: "70%", left: "8%", size: 26, delay: 1.5 },
  { top: "25%", right: "15%", size: 22, delay: 0.3 },
  { top: "80%", right: "12%", size: 28, delay: 1.0 },
  { top: "45%", left: "12%", size: 20, delay: 1.8 },
  { top: "65%", right: "18%", size: 24, delay: 0.6 },
];

export function HeroSection() {
  const [, navigate] = useLocation();
  const [cityIndex, setCityIndex] = useState(0);
  const { user } = useAuth();
  const { login } = useLogin();

  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cityNames: string[] = cityData?.map(c => c.name) ?? [...CITIES];

  useEffect(() => {
    if (cityNames.length === 0) return;
    const interval = setInterval(() => {
      setCityIndex((prev) => (prev + 1) % cityNames.length);
    }, 2000);
    return () => clearInterval(interval);
  }, [cityNames.length]);

  function handleExploreClubs() {
    if (user) {
      if (!user.quizCompleted) {
        navigate("/onboarding");
      } else {
        navigate("/explore");
      }
    } else {
      sessionStorage.setItem("redirectAfterAuth", "/onboarding");
      login("/onboarding");
    }
  }

  function handleStartClub() {
    if (user) {
      navigate("/create");
    } else {
      login("/create");
    }
  }

  return (
    <section
      id="hero"
      className="relative min-h-[92vh] flex flex-col items-center justify-center px-4 sm:px-6 overflow-hidden"
      style={{
        background: "linear-gradient(165deg, #09090B 0%, #18181B 50%, #1e1250 100%)",
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 80% 50% at 50% 60%, rgba(255,255,255,0.08) 0%, transparent 70%)",
        }}
        aria-hidden="true"
      />

      {FLOATING_ICONS.map((item, i) => {
        const pos = ICON_POSITIONS[i];
        if (!pos) return null;
        return (
          <motion.div
            key={item.label}
            className="absolute pointer-events-none"
            style={{
              top: pos.top,
              left: "left" in pos ? pos.left : undefined,
              right: "right" in pos ? pos.right : undefined,
              opacity: 0.08,
            }}
            animate={{
              y: [0, -12, 0, 8, 0],
            }}
            transition={{
              duration: 6 + i * 0.5,
              repeat: Infinity,
              delay: pos.delay,
              ease: "easeInOut",
            }}
          >
            <item.Icon
              style={{ width: pos.size, height: pos.size, color: "rgba(167,139,250,0.8)" }}
              strokeWidth={1.5}
            />
          </motion.div>
        );
      })}

      <div className="relative z-10 text-center max-w-[800px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8 text-[11px] font-bold tracking-widest uppercase"
          style={{
            background: "rgba(255,255,255,0.07)",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "var(--terra-light)",
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          India's Hobby Club Platform
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="font-display font-extrabold leading-[0.95] tracking-tight mb-6"
          style={{
            fontSize: "clamp(40px, 8vw, 80px)",
            letterSpacing: "-2px",
            color: "#FFFFFF",
          }}
          data-testid="text-hero-headline"
        >
          Your city's hobby scene.{" "}
          <em style={{ color: "var(--terra-light)", fontStyle: "italic" }}>
            All in one place.
          </em>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.35 }}
          className="max-w-[480px] mx-auto mb-10 leading-relaxed"
          style={{
            fontSize: "clamp(16px, 2.2vw, 20px)",
            color: "rgba(255,255,255,0.55)",
          }}
          data-testid="text-hero-subheadline"
        >
          Discover clubs, join meetups, find your people.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12"
        >
          <button
            onClick={handleExploreClubs}
            className="rounded-full px-10 py-4 text-base font-bold transition-all"
            style={{
              background: "var(--terra)",
              color: "white",
              boxShadow: "0 4px 32px rgba(0,0,0,0.5)",
            }}
            data-testid="button-explore-clubs"
          >
            Explore Clubs &rarr;
          </button>
          <button
            onClick={handleStartClub}
            className="rounded-full px-8 py-4 text-sm font-medium transition-all"
            style={{
              background: "transparent",
              border: "1.5px solid rgba(255,255,255,0.15)",
              color: "rgba(255,255,255,0.75)",
            }}
            data-testid="button-start-club"
          >
            Start a Club
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.7 }}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {cityNames.slice(0, 6).map((city, i) => (
            <span
              key={city}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium tracking-wide"
              style={{
                background: cityIndex === i ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)",
                color: cityIndex === i ? "var(--terra-light)" : "rgba(255,255,255,0.35)",
                border: "1px solid",
                borderColor: cityIndex === i ? "rgba(0,0,0,0.4)" : "rgba(255,255,255,0.06)",
                transition: "all 0.4s ease",
              }}
              data-testid={`pill-city-${city.toLowerCase()}`}
            >
              <MapPin style={{ width: 10, height: 10 }} />
              {city}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
