import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { Mountain, Camera, Bike, Music, ChefHat, Users, MapPin, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";
import { useQuery } from "@tanstack/react-query";
import type { PlatformCity } from "@shared/schema";
import { CITIES } from "@shared/schema";

const MOCK_CARDS = [
  {
    icon: Mountain,
    label: "Hyd Trekkers",
    members: 234,
    city: "Hyderabad",
    color: "#34d399",
    bg: "linear-gradient(135deg, #052e16 0%, #064e3b 100%)",
    border: "rgba(52,211,153,0.2)",
  },
  {
    icon: Camera,
    label: "Mumbai Lens",
    members: 189,
    city: "Mumbai",
    color: "#60a5fa",
    bg: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)",
    border: "rgba(96,165,250,0.2)",
  },
  {
    icon: Bike,
    label: "BLR Cyclists",
    members: 312,
    city: "Bangalore",
    color: "#a78bfa",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #4c1d95 100%)",
    border: "rgba(167,139,250,0.2)",
  },
  {
    icon: Music,
    label: "Chennai Jams",
    members: 98,
    city: "Chennai",
    color: "#fb923c",
    bg: "linear-gradient(135deg, #1c0a00 0%, #7c2d12 100%)",
    border: "rgba(251,146,60,0.2)",
  },
  {
    icon: ChefHat,
    label: "Pune Food Tribe",
    members: 156,
    city: "Pune",
    color: "#f472b6",
    bg: "linear-gradient(135deg, #1a0019 0%, #701a75 100%)",
    border: "rgba(244,114,182,0.2)",
  },
];

const CARD_META = [
  { top: "12%", left: "3%",  depth: 0.04, rotate: -4,  delay: 0 },
  { top: "52%", left: "1%",  depth: 0.06, rotate: -2,  delay: 0.15 },
  { top: "30%", right: "3%", depth: 0.05, rotate: 3,   delay: 0.08 },
  { top: "64%", right: "2%", depth: 0.03, rotate: -3,  delay: 0.22 },
  { top: "80%", left: "5%",  depth: 0.035, rotate: 2,  delay: 0.3 },
];

function FloatingCard({
  card,
  meta,
  mouseX,
  mouseY,
}: {
  card: (typeof MOCK_CARDS)[number];
  meta: (typeof CARD_META)[number];
  mouseX: number;
  mouseY: number;
}) {
  const Icon = card.icon;
  const dx = mouseX * meta.depth * 40;
  const dy = mouseY * meta.depth * 40;

  const posStyle: React.CSSProperties = {
    position: "absolute",
    top: "top" in meta ? meta.top : undefined,
    bottom: "bottom" in meta ? (meta as any).bottom : undefined,
    left: "left" in meta ? meta.left : undefined,
    right: "right" in meta ? meta.right : undefined,
  };

  return (
    <motion.div
      style={posStyle}
      className="hidden lg:block pointer-events-none select-none"
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{
        opacity: 1,
        scale: 1,
        x: dx,
        y: dy,
        rotate: meta.rotate,
      }}
      transition={{
        opacity: { duration: 0.6, delay: meta.delay + 0.6 },
        scale:   { duration: 0.5, delay: meta.delay + 0.6 },
        x:       { type: "spring", stiffness: 60, damping: 20 },
        y:       { type: "spring", stiffness: 60, damping: 20 },
        rotate:  { duration: 0 },
      }}
    >
      <div
        style={{
          width: 172,
          background: card.bg,
          border: `1px solid ${card.border}`,
          borderRadius: 16,
          padding: "14px 16px",
          backdropFilter: "blur(12px)",
          boxShadow: `0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px ${card.border}`,
        }}
      >
        <div className="flex items-center gap-2 mb-2">
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: `${card.color}22`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon style={{ width: 15, height: 15, color: card.color }} strokeWidth={1.8} />
          </div>
          <span
            style={{ fontSize: 11, fontWeight: 700, color: "#FAFAFA", lineHeight: 1.2 }}
          >
            {card.label}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span
            style={{ fontSize: 10, color: "rgba(255,255,255,0.4)", display: "flex", alignItems: "center", gap: 3 }}
          >
            <Users style={{ width: 9, height: 9 }} />
            {card.members} members
          </span>
          <span
            style={{ fontSize: 10, color: "rgba(255,255,255,0.3)", display: "flex", alignItems: "center", gap: 2 }}
          >
            <MapPin style={{ width: 8, height: 8 }} />
            {card.city}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export function LandingHero() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { login } = useLogin();
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const heroRef = useRef<HTMLElement>(null);

  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cityNames: string[] = cityData?.map(c => c.name) ?? [...CITIES];

  const handleMouseMove = useCallback((e: MouseEvent) => {
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    setMouse({
      x: (e.clientX - cx) / (rect.width / 2),
      y: (e.clientY - cy) / (rect.height / 2),
    });
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [handleMouseMove]);

  function handleExploreClubs() {
    if (user) {
      navigate(user.quizCompleted ? "/explore" : "/onboarding");
    } else {
      sessionStorage.setItem("redirectAfterAuth", "/onboarding");
      login("/onboarding");
    }
  }

  function handleStartClub() {
    if (user) navigate("/create");
    else login("/create");
  }

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative min-h-[100vh] flex flex-col items-center justify-center px-4 sm:px-6 overflow-hidden"
      style={{ background: "#000000" }}
    >
      <div
        className="absolute pointer-events-none"
        style={{
          width: 700, height: 700,
          top: "-15%", left: "-10%",
          background: "radial-gradient(ellipse, rgba(124,58,237,0.22) 0%, transparent 70%)",
          animation: "orb-float-1 18s ease-in-out infinite",
          filter: "blur(60px)",
        }}
        aria-hidden="true"
      />
      <div
        className="absolute pointer-events-none"
        style={{
          width: 600, height: 600,
          bottom: "-10%", right: "-8%",
          background: "radial-gradient(ellipse, rgba(249,115,22,0.18) 0%, transparent 70%)",
          animation: "orb-float-2 22s ease-in-out infinite",
          filter: "blur(60px)",
        }}
        aria-hidden="true"
      />
      <div
        className="absolute pointer-events-none"
        style={{
          width: 500, height: 500,
          top: "30%", right: "20%",
          background: "radial-gradient(ellipse, rgba(14,165,233,0.12) 0%, transparent 70%)",
          animation: "orb-float-3 15s ease-in-out infinite",
          filter: "blur(50px)",
        }}
        aria-hidden="true"
      />

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.03) 1px, transparent 0)",
          backgroundSize: "40px 40px",
        }}
        aria-hidden="true"
      />

      {MOCK_CARDS.map((card, i) => (
        <FloatingCard
          key={card.label}
          card={card}
          meta={CARD_META[i] ?? CARD_META[0]}
          mouseX={mouse.x}
          mouseY={mouse.y}
        />
      ))}

      <div className="relative z-10 text-center max-w-[780px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8 text-[11px] font-bold tracking-widest uppercase"
          style={{
            background: "rgba(124,58,237,0.12)",
            border: "1px solid rgba(124,58,237,0.3)",
            color: "#a78bfa",
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ background: "#a78bfa" }}
          />
          India's Hobby Club Platform
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="font-display font-black leading-[1.0] tracking-tight mb-6"
          style={{ fontSize: "clamp(42px, 8vw, 88px)" }}
          data-testid="text-hero-headline"
        >
          <span style={{ color: "#FFFFFF" }}>Find your tribe.</span>
          <br />
          <span
            style={{
              background: "linear-gradient(135deg, #a78bfa 0%, #60a5fa 50%, #34d399 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            In your city.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.38 }}
          className="max-w-[480px] mx-auto mb-10 leading-relaxed"
          style={{ fontSize: "clamp(15px, 2vw, 19px)", color: "rgba(255,255,255,0.5)" }}
          data-testid="text-hero-subheadline"
        >
          Join hobby clubs across 20+ Indian cities. Real people, real meetups — no algorithm, just your people.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.52 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-14"
        >
          <button
            onClick={handleExploreClubs}
            className="group inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold transition-all duration-200"
            style={{
              background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
              color: "white",
              boxShadow: "0 4px 32px rgba(124,58,237,0.45), 0 0 0 1px rgba(124,58,237,0.3)",
            }}
            data-testid="button-explore-clubs"
          >
            Explore Clubs
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button
            onClick={handleStartClub}
            className="rounded-full px-8 py-4 text-sm font-semibold transition-all duration-200"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.12)",
              color: "rgba(255,255,255,0.8)",
            }}
            data-testid="button-start-club"
          >
            Start a Club
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.75 }}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {cityNames.slice(0, 8).map((city) => (
            <span
              key={city}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-medium tracking-wide"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "rgba(255,255,255,0.35)",
              }}
              data-testid={`pill-city-${city.toLowerCase()}`}
            >
              <MapPin style={{ width: 8, height: 8 }} />
              {city}
            </span>
          ))}
        </motion.div>
      </div>

      <div
        className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        style={{ background: "linear-gradient(to bottom, transparent, #000000)" }}
        aria-hidden="true"
      />
    </section>
  );
}
