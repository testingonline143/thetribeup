import { useState, useEffect } from "react";
import { Menu, X, Compass, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useLogin } from "@/hooks/use-login";
import { Link, useLocation } from "wouter";

const AMBER = "#E8A020";
const TEXT = "#F5EDD8";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const { login } = useLogin();

  function handleListClub() {
    if (isAuthenticated) navigate("/create");
    else login("/create");
  }

  const displayName = user?.firstName || user?.email || "You";

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled ? "rgba(15,12,9,0.88)" : "transparent",
        backdropFilter: scrolled ? "blur(20px)" : "none",
        WebkitBackdropFilter: scrolled ? "blur(20px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(200,155,80,0.1)" : "1px solid transparent",
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-2 h-16">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5" data-testid="link-home">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: AMBER }}
              >
                <span className="text-[13px] font-black" style={{ color: "#0F0C09" }}>C</span>
              </div>
              <span
                className="text-lg font-display font-black tracking-tight"
                style={{ color: TEXT }}
              >
                CultFam
              </span>
            </Link>

            <button
              onClick={() => isAuthenticated ? navigate("/explore") : login("/explore")}
              className="hidden sm:flex items-center gap-1.5 text-[13px] font-medium bg-transparent border-0 cursor-pointer transition-colors"
              style={{ color: "rgba(245,237,216,0.45)" }}
              data-testid="link-explore"
            >
              <Compass className="w-3.5 h-3.5" />
              Explore
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/profile"
                  className="text-[13px] font-medium px-3 transition-colors"
                  style={{ color: "rgba(245,237,216,0.55)" }}
                  data-testid="link-profile"
                >
                  {displayName}
                </Link>
                <button
                  className="text-[12px] font-medium px-4 py-2 rounded-full transition-all bg-transparent cursor-pointer"
                  style={{
                    border: "1px solid rgba(200,155,80,0.15)",
                    color: "rgba(245,237,216,0.4)",
                  }}
                  onClick={() => logout()}
                  data-testid="button-sign-out"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                className="hidden sm:inline-flex text-[13px] font-medium px-4 py-2 rounded-full bg-transparent cursor-pointer transition-all"
                style={{
                  border: "1px solid rgba(200,155,80,0.15)",
                  color: "rgba(245,237,216,0.55)",
                }}
                onClick={() => login("/home")}
                data-testid="button-sign-in"
              >
                Sign In
              </button>
            )}

            <button
              onClick={handleListClub}
              className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-bold px-5 py-2.5 rounded-full transition-all duration-200 cursor-pointer"
              style={{
                background: AMBER,
                color: "#0F0C09",
                boxShadow: "0 2px 12px rgba(232,160,32,0.25)",
              }}
              data-testid="button-list-club-nav"
            >
              List Your Club
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer"
              style={{ background: "rgba(232,160,32,0.08)", border: "1px solid rgba(232,160,32,0.15)", color: TEXT }}
              onClick={() => setMobileOpen(!mobileOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t overflow-hidden"
            style={{ background: "rgba(15,12,9,0.97)", backdropFilter: "blur(20px)", borderColor: "rgba(200,155,80,0.1)" }}
          >
            <div className="px-4 py-4 flex flex-col gap-1">
              <button
                className="flex items-center gap-2 text-[14px] font-medium px-3 py-2.5 rounded-xl text-left w-full bg-transparent border-0 cursor-pointer"
                style={{ color: "rgba(245,237,216,0.65)" }}
                onClick={() => { isAuthenticated ? navigate("/explore") : login("/explore"); setMobileOpen(false); }}
                data-testid="link-explore-mobile"
              >
                <Compass className="w-4 h-4" />
                Explore Clubs
              </button>

              {isAuthenticated ? (
                <>
                  <Link
                    href="/profile"
                    className="text-[14px] font-medium px-3 py-2.5 rounded-xl"
                    style={{ color: "rgba(245,237,216,0.65)" }}
                    data-testid="link-profile-mobile"
                    onClick={() => setMobileOpen(false)}
                  >
                    My Profile ({displayName})
                  </Link>
                  <button
                    className="text-[14px] font-medium px-3 py-2.5 rounded-xl text-left bg-transparent border-0 cursor-pointer"
                    style={{ color: "rgba(245,237,216,0.35)" }}
                    onClick={() => logout()}
                    data-testid="button-sign-out-mobile"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  className="text-[14px] font-medium px-3 py-2.5 rounded-xl text-left bg-transparent border-0 cursor-pointer"
                  style={{ color: "rgba(245,237,216,0.65)" }}
                  onClick={() => { login("/home"); setMobileOpen(false); }}
                  data-testid="button-sign-in-mobile"
                >
                  Sign In
                </button>
              )}

              <button
                className="flex items-center justify-center gap-2 mt-2 rounded-xl py-3 text-[14px] font-bold cursor-pointer border-0"
                style={{ background: AMBER, color: "#0F0C09" }}
                onClick={() => { handleListClub(); setMobileOpen(false); }}
                data-testid="button-list-club-mobile"
              >
                List Your Club
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
