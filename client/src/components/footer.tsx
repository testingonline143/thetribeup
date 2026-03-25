import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { CITIES } from "@shared/schema";
import type { PlatformCity } from "@shared/schema";

const AMBER = "#E8A020";
const TEXT = "#F5EDD8";

export function Footer() {
  const { data: cityData } = useQuery<PlatformCity[]>({ queryKey: ["/api/cities"] });
  const cityNames: string[] = cityData?.map(c => c.name) ?? [...CITIES];

  return (
    <footer
      className="py-14 sm:py-20"
      style={{ background: "#0F0C09", borderTop: "1px solid rgba(200,155,80,0.08)" }}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5 mb-3">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ background: AMBER }}
            >
              <span className="text-[14px] font-black" style={{ color: "#0F0C09" }}>C</span>
            </div>
            <span
              className="text-xl font-display font-black"
              style={{ color: TEXT }}
            >
              CultFam
            </span>
          </div>

          <p
            className="text-[13px] mb-8"
            style={{ color: "rgba(245,237,216,0.28)" }}
            data-testid="text-footer-tagline"
          >
            For India's hobby tribes
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 mb-8 max-w-2xl">
            {cityNames.map((city) => (
              <span
                key={city}
                className="inline-flex items-center gap-1 text-[10px] tracking-wide"
                style={{ color: "rgba(245,237,216,0.16)" }}
                data-testid={`text-footer-city-${city.toLowerCase()}`}
              >
                <MapPin style={{ width: 8, height: 8 }} />
                {city}
              </span>
            ))}
          </div>

          <div
            className="text-[11px]"
            style={{ color: "rgba(245,237,216,0.12)" }}
            data-testid="text-footer-copyright"
          >
            &copy; {new Date().getFullYear()} CultFam &middot; Built for India's hobby community
          </div>
        </div>
      </div>
    </footer>
  );
}
