import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X, Compass } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";
import { Link, useLocation } from "wouter";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { login } = useLogin();

  function handleListClub() {
    if (isAuthenticated) {
      navigate("/create");
    } else {
      login("/create");
    }
  }

  const displayName = user?.firstName || user?.email || "User";

  useEffect(() => {
    const handleScroll = () => {
      const heroEl = document.getElementById("hero");
      if (heroEl) {
        const heroBottom = heroEl.offsetTop + heroEl.offsetHeight;
        setScrolled(window.scrollY > heroBottom - 80);
      } else {
        setScrolled(window.scrollY > 100);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navBg = scrolled
    ? "rgba(24,24,27,0.92)"
    : "transparent";
  const navBorder = scrolled
    ? "rgba(255,255,255,0.08)"
    : "transparent";
  const textColor = "#FFFFFF";
  const mutedColor = scrolled ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.6)";
  const pillBg = scrolled ? "rgba(139,92,246,0.12)" : "rgba(255,255,255,0.07)";
  const pillColor = "rgba(255,255,255,0.6)";

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: navBg,
        backdropFilter: scrolled ? "blur(20px)" : "none",
        WebkitBackdropFilter: scrolled ? "blur(20px)" : "none",
        borderBottom: `1px solid ${navBorder}`,
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-2 h-16">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2"
              data-testid="link-home"
            >
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: "var(--terra)" }} />
              <span className="text-xl font-display font-black tracking-tight" style={{ color: textColor }}>CultFam</span>
            </Link>
            <button
              onClick={() => isAuthenticated ? navigate("/explore") : login("/explore")}
              className="hidden sm:flex items-center gap-1 text-sm transition-colors bg-transparent border-0 cursor-pointer"
              style={{ color: mutedColor }}
              data-testid="link-explore"
            >
              <Compass className="w-4 h-4" />
              Explore
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span
              className="hidden sm:inline-flex text-[11px] font-semibold tracking-widest uppercase px-3 py-1 rounded-full"
              style={{ color: pillColor, background: pillBg }}
            >
              {user?.city || "Tirupati"}
            </span>
            {isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/profile"
                  className="text-sm font-medium transition-colors"
                  style={{ color: textColor }}
                  data-testid="link-profile"
                >
                  {displayName}
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full text-xs"
                  style={{ borderColor: "rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.7)", background: "transparent" }}
                  onClick={() => logout()}
                  data-testid="button-sign-out"
                >
                  Sign Out
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="outline"
                className="rounded-full hidden sm:inline-flex"
                style={{ borderColor: "rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.7)", background: "transparent" }}
                onClick={() => login("/home")}
                data-testid="button-sign-in"
              >
                Sign In
              </Button>
            )}
            <Button
              size="sm"
              className="rounded-full hidden sm:inline-flex font-semibold"
              style={{ background: "var(--terra)", color: "white", boxShadow: "0 2px 16px rgba(139,92,246,0.35)" }}
              onClick={handleListClub}
              data-testid="button-list-club-nav"
            >
              List Your Club
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="md:hidden"
              style={{ color: textColor }}
              onClick={() => setMobileOpen(!mobileOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t"
            style={{ background: "rgba(24,24,27,0.97)", backdropFilter: "blur(20px)", borderColor: "rgba(255,255,255,0.08)" }}
          >
            <div className="px-4 py-3 flex flex-col gap-1">
              <button
                className="flex items-center gap-2 text-sm font-medium px-3 py-1.5 bg-transparent border-0 cursor-pointer w-full text-left"
                style={{ color: "rgba(255,255,255,0.8)" }}
                onClick={() => { isAuthenticated ? navigate("/explore") : login("/explore"); setMobileOpen(false); }}
                data-testid="link-explore-mobile"
              >
                <Compass className="w-4 h-4" />
                Explore Clubs
              </button>
              {isAuthenticated ? (
                <div className="flex flex-col gap-1 mt-2">
                  <Link href="/profile" className="text-sm font-medium transition-colors px-3 py-1.5" style={{ color: "rgba(255,255,255,0.8)" }} data-testid="link-profile-mobile" onClick={() => setMobileOpen(false)}>
                    My Profile ({displayName})
                  </Link>
                  {user && !user.quizCompleted && (
                    <Link href="/onboarding" className="text-sm font-medium px-3 py-1.5" style={{ color: "var(--terra-light)" }} data-testid="link-quiz-mobile" onClick={() => setMobileOpen(false)}>
                      Take Quiz
                    </Link>
                  )}
                  <Button size="sm" variant="outline" className="rounded-full text-xs self-start" style={{ borderColor: "rgba(255,255,255,0.15)", color: "rgba(255,255,255,0.7)", background: "transparent" }} onClick={() => logout()} data-testid="button-sign-out-mobile">
                    Sign Out
                  </Button>
                </div>
              ) : (
                <Button variant="ghost" size="sm" className="justify-start" style={{ color: "rgba(255,255,255,0.7)" }} onClick={() => { login("/home"); setMobileOpen(false); }} data-testid="button-sign-in-mobile">
                  Sign In
                </Button>
              )}
              <Button
                size="sm"
                className="mt-2 rounded-full font-semibold"
                style={{ background: "var(--terra)", color: "white" }}
                onClick={() => { handleListClub(); setMobileOpen(false); }}
                data-testid="button-list-club-mobile"
              >
                List Your Club
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
