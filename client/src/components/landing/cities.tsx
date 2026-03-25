import { useState } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { CITIES } from "@shared/schema";
import type { PlatformCity } from "@shared/schema";

const CITY_COLORS = [
  "#a78bfa", "#60a5fa", "#34d399", "#fb923c",
  "#f472b6", "#38bdf8", "#4ade80", "#facc15",
  "#c084fc", "#f87171", "#2dd4bf", "#e879f9",
];

export function LandingCities() {
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);

  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cityNames: string[] = cityData?.map(c => c.name) ?? [...CITIES];

  return (
    <section
      className="py-16 sm:py-24"
      style={{ background: "#000000" }}
      data-testid="section-cities"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-10"
        >
          <div
            className="text-[11px] font-bold tracking-widest uppercase mb-3"
            style={{ color: "rgba(96,165,250,0.7)" }}
          >
            Growing across India
          </div>
          <h2
            className="font-display font-extrabold"
            style={{ fontSize: "clamp(26px, 4vw, 38px)", color: "#FAFAFA", letterSpacing: "-0.5px" }}
            data-testid="text-cities-heading"
          >
            Active in your city
          </h2>
          <p
            className="mt-3 text-[14px]"
            style={{ color: "rgba(255,255,255,0.4)" }}
          >
            Hover a city to explore its clubs
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="flex flex-wrap justify-center gap-3"
        >
          {cityNames.map((city, i) => {
            const color = CITY_COLORS[i % CITY_COLORS.length];
            const isHovered = hoveredCity === city;
            return (
              <motion.button
                key={city}
                onMouseEnter={() => setHoveredCity(city)}
                onMouseLeave={() => setHoveredCity(null)}
                whileHover={{ y: -2 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold transition-all duration-200"
                style={{
                  background: isHovered ? `${color}18` : "rgba(255,255,255,0.04)",
                  border: `1px solid ${isHovered ? color + "45" : "rgba(255,255,255,0.08)"}`,
                  color: isHovered ? color : "rgba(255,255,255,0.55)",
                  boxShadow: isHovered ? `0 0 20px ${color}20` : "none",
                }}
                data-testid={`pill-city-explore-${city.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <MapPin style={{ width: 12, height: 12 }} />
                {city}
              </motion.button>
            );
          })}
        </motion.div>
      </div>
    </section>
  );
}
