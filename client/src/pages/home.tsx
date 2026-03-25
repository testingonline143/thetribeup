import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { LandingHero } from "@/components/landing/hero";
import { LandingStats } from "@/components/landing/stats";
import { LandingMarquee } from "@/components/landing/marquee";
import { LandingBento } from "@/components/landing/bento";
import { LandingHowItWorks } from "@/components/landing/how-it-works";
import { LandingOrganizerPitch } from "@/components/landing/organizer-pitch";
import { LandingCities } from "@/components/landing/cities";
import { LandingFinalCta } from "@/components/landing/final-cta";

export default function Home() {
  return (
    <div className="min-h-screen" style={{ background: "#000000" }}>
      <Navbar />
      <LandingHero />
      <LandingStats />
      <LandingMarquee />
      <LandingBento />
      <LandingHowItWorks />
      <LandingOrganizerPitch />
      <LandingCities />
      <LandingFinalCta />
      <Footer />
    </div>
  );
}
