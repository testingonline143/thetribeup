import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { MapPin, Zap, Clock } from "lucide-react";
import { CITIES } from "@shared/schema";
import type { PlatformCity } from "@shared/schema";

type CityStatRow = { city: string; clubCount: number };

export function LandingCities() {
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);

  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const { data: statsData } = useQuery<CityStatRow[]>({ queryKey: ["/api/city-stats"] });

  const cityNames: string[] = cityData?.map(c => c.name) ?? [...CITIES];

  const clubCountByCity: Record<string, number> = {};
  if (statsData) {
    for (const row of statsData) {
      clubCountByCity[row.city] = row.clubCount;
    }
  }

  const liveCities = cityNames.filter(c => (clubCountByCity[c] ?? 0) > 0);
  const comingCities = cityNames.filter(c => (clubCountByCity[c] ?? 0) === 0);

  return (
    <section
      className="py-16 sm:py-24"
      style={{ background: "#000000", borderTop: "1px solid rgba(255,255,255,0.06)" }}
      data-testid="section-cities"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div
            className="text-[11px] font-bold tracking-widest uppercase mb-3"
            style={{ color: "rgba(255,255,255,0.3)" }}
          >
            Launching city by city
          </div>
          <h2
            className="font-display font-extrabold"
            style={{ fontSize: "clamp(26px, 4vw, 38px)", color: "#FFFFFF", letterSpacing: "-0.5px" }}
            data-testid="text-cities-heading"
          >
            Is your city on the map?
          </h2>
          <p
            className="mt-3 text-[14px] max-w-md mx-auto"
            style={{ color: "rgba(255,255,255,0.35)" }}
          >
            We're rolling out one city at a time. The first organiser in each city sets the tone for everyone else.
          </p>
        </motion.div>

        {liveCities.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <div className="flex items-center gap-2 mb-4">
              <Zap className="w-3.5 h-3.5" style={{ color: "#FFFFFF" }} />
              <span className="text-[11px] font-bold tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.6)" }}>
                Live now
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              {liveCities.map((city) => {
                const isHovered = hoveredCity === city;
                const count = clubCountByCity[city] ?? 0;
                return (
                  <div key={city} className="relative">
                    <motion.button
                      onMouseEnter={() => setHoveredCity(city)}
                      onMouseLeave={() => setHoveredCity(null)}
                      whileHover={{ y: -2, scale: 1.03 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold cursor-pointer"
                      style={{
                        background: isHovered ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)",
                        border: `1px solid ${isHovered ? "rgba(255,255,255,0.3)" : "rgba(255,255,255,0.12)"}`,
                        color: isHovered ? "#FFFFFF" : "rgba(255,255,255,0.6)",
                      }}
                      data-testid={`pill-city-live-${city.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#FFFFFF" }} />
                      <MapPin style={{ width: 11, height: 11 }} />
                      {city}
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                        style={{ background: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.7)" }}
                        data-testid={`badge-club-count-${city.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        {count} club{count !== 1 ? "s" : ""}
                      </span>
                    </motion.button>

                    <AnimatePresence>
                      {isHovered && (
                        <motion.div
                          initial={{ opacity: 0, y: 4, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap pointer-events-none z-10"
                          style={{
                            background: "#1A1A1A",
                            border: "1px solid rgba(255,255,255,0.15)",
                            color: "rgba(255,255,255,0.8)",
                            backdropFilter: "blur(8px)",
                            boxShadow: "0 4px 16px rgba(0,0,0,0.6)",
                          }}
                          data-testid={`tooltip-city-${city.toLowerCase().replace(/\s+/g, "-")}`}
                        >
                          {count} club{count !== 1 ? "s" : ""} active · Explore →
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {comingCities.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-3.5 h-3.5" style={{ color: "rgba(255,255,255,0.2)" }} />
              <span className="text-[11px] font-bold tracking-widest uppercase" style={{ color: "rgba(255,255,255,0.2)" }}>
                Waiting for their first organiser
              </span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {comingCities.map((city) => {
                const isHovered = hoveredCity === city;
                return (
                  <div key={city} className="relative">
                    <motion.button
                      onMouseEnter={() => setHoveredCity(city)}
                      onMouseLeave={() => setHoveredCity(null)}
                      whileHover={{ y: -1 }}
                      transition={{ type: "spring", stiffness: 300, damping: 20 }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-medium cursor-pointer"
                      style={{
                        background: isHovered ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.02)",
                        border: `1px solid ${isHovered ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)"}`,
                        color: isHovered ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.18)",
                      }}
                      data-testid={`pill-city-coming-${city.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      <MapPin style={{ width: 10, height: 10 }} />
                      {city}
                    </motion.button>

                    <AnimatePresence>
                      {isHovered && (
                        <motion.div
                          initial={{ opacity: 0, y: 4, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 4, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap pointer-events-none z-10"
                          style={{
                            background: "#1A1A1A",
                            border: "1px solid rgba(255,255,255,0.12)",
                            color: "rgba(255,255,255,0.6)",
                            backdropFilter: "blur(8px)",
                            boxShadow: "0 4px 16px rgba(0,0,0,0.6)",
                          }}
                          data-testid={`tooltip-city-${city.toLowerCase().replace(/\s+/g, "-")}`}
                        >
                          Be the first organiser in {city} →
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
