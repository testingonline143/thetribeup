import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";
import { useQuery } from "@tanstack/react-query";
import type { PlatformCity } from "@shared/schema";
import { CITIES } from "@shared/schema";

export function LandingHero() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { login } = useLogin();

  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cities: string[] = cityData?.map(c => c.name).slice(0, 8) ?? [...CITIES].slice(0, 8);

  function handleExploreClubs() {
    if (user) navigate(user.quizCompleted ? "/explore" : "/onboarding");
    else { sessionStorage.setItem("redirectAfterAuth", "/onboarding"); login("/onboarding"); }
  }

  function handleStartClub() {
    if (user) navigate("/create");
    else login("/create");
  }

  return (
    <section
      className="relative flex flex-col items-center justify-center min-h-[100vh] overflow-hidden"
      style={{ background: "#000000" }}
      data-testid="section-hero"
    >
      <div className="relative z-10 flex flex-col items-center text-center w-full max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-16">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full mb-10 text-[11px] font-bold tracking-[0.12em] uppercase"
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.12)",
            color: "rgba(255,255,255,0.55)",
          }}
          data-testid="badge-hero"
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.5)" }} />
          India's hobby club platform
        </motion.div>

        {/* Bebas Neue headline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.18 }}
          className="font-mono leading-[0.92] tracking-wider mb-8 select-none"
          style={{ fontSize: "clamp(68px, 15vw, 148px)" }}
          data-testid="text-hero-headline"
          aria-label="Find your tribe."
        >
          <div style={{ color: "#FFFFFF" }}>FIND YOUR</div>
          <div style={{ color: "rgba(255,255,255,0.45)" }}>TRIBE.</div>
        </motion.div>

        {/* Sub-headline */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="max-w-[440px] mx-auto mb-10 leading-relaxed"
          style={{ fontSize: "clamp(15px, 2vw, 17px)", color: "rgba(255,255,255,0.4)" }}
          data-testid="text-hero-subheadline"
        >
          Real hobby clubs. Real meetups. Real people — in your city, waiting to meet you.
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.42 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-14"
        >
          <button
            onClick={handleExploreClubs}
            className="group inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold transition-all duration-200"
            style={{
              background: "#FFFFFF",
              color: "#000000",
            }}
            data-testid="button-hero-explore"
          >
            Explore Clubs
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
          </button>
          <button
            onClick={handleStartClub}
            className="inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold transition-all duration-200"
            style={{
              background: "transparent",
              border: "1px solid rgba(255,255,255,0.15)",
              color: "rgba(255,255,255,0.6)",
            }}
            data-testid="button-hero-start"
          >
            Start a Club
          </button>
        </motion.div>

        {/* City pills */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.55 }}
          className="flex flex-wrap items-center justify-center gap-2"
          data-testid="group-hero-cities"
        >
          <span className="text-[11px] font-medium tracking-wide mr-1" style={{ color: "rgba(255,255,255,0.2)" }}>
            Live in
          </span>
          {cities.map((city) => (
            <span
              key={city}
              className="text-[11px] font-medium px-3 py-1 rounded-full"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "rgba(255,255,255,0.35)",
              }}
              data-testid={`pill-hero-city-${city.toLowerCase().replace(/\s+/g, "-")}`}
            >
              {city}
            </span>
          ))}
          <span className="text-[11px] font-medium" style={{ color: "rgba(255,255,255,0.15)" }}>& more</span>
        </motion.div>
      </div>
    </section>
  );
}
