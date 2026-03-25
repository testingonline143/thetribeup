import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X, Compass, ArrowRight } from "lucide-react";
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
    if (isAuthenticated) navigate("/create");
    else login("/create");
  }

  const displayName = user?.firstName || user?.email || "User";

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 60);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        background: scrolled ? "rgba(0,0,0,0.85)" : "transparent",
        backdropFilter: scrolled ? "blur(24px)" : "none",
        WebkitBackdropFilter: scrolled ? "blur(24px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(255,255,255,0.06)" : "1px solid transparent",
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between gap-2 h-16">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2" data-testid="link-home">
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)" }}
              >
                <span className="text-[13px] font-black text-white">C</span>
              </div>
              <span
                className="text-lg font-display font-black tracking-tight"
                style={{ color: "#FAFAFA" }}
              >
                CultFam
              </span>
            </Link>

            <button
              onClick={() => isAuthenticated ? navigate("/explore") : login("/explore")}
              className="hidden sm:flex items-center gap-1.5 text-[13px] font-medium transition-colors bg-transparent border-0 cursor-pointer"
              style={{ color: "rgba(255,255,255,0.5)" }}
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
                  className="text-[13px] font-medium transition-colors px-3"
                  style={{ color: "rgba(255,255,255,0.6)" }}
                  data-testid="link-profile"
                >
                  {displayName}
                </Link>
                <button
                  className="text-[12px] font-medium px-4 py-2 rounded-full transition-all"
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: "rgba(255,255,255,0.5)",
                    cursor: "pointer",
                  }}
                  onClick={() => logout()}
                  data-testid="button-sign-out"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                className="hidden sm:inline-flex text-[13px] font-medium px-4 py-2 rounded-full transition-all"
                style={{
                  background: "transparent",
                  border: "1px solid rgba(255,255,255,0.12)",
                  color: "rgba(255,255,255,0.6)",
                  cursor: "pointer",
                }}
                onClick={() => login("/home")}
                data-testid="button-sign-in"
              >
                Sign In
              </button>
            )}

            <button
              onClick={handleListClub}
              className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-bold px-5 py-2.5 rounded-full transition-all duration-200"
              style={{
                background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
                color: "white",
                boxShadow: "0 2px 16px rgba(124,58,237,0.35)",
                cursor: "pointer",
              }}
              data-testid="button-list-club-nav"
            >
              List Your Club
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              className="md:hidden w-9 h-9 flex items-center justify-center rounded-lg transition-colors"
              style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", color: "#FAFAFA" }}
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
            style={{ background: "rgba(0,0,0,0.95)", backdropFilter: "blur(24px)", borderColor: "rgba(255,255,255,0.07)" }}
          >
            <div className="px-4 py-4 flex flex-col gap-2">
              <button
                className="flex items-center gap-2 text-[14px] font-medium px-3 py-2.5 rounded-xl text-left w-full bg-transparent border-0 cursor-pointer"
                style={{ color: "rgba(255,255,255,0.7)" }}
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
                    style={{ color: "rgba(255,255,255,0.7)" }}
                    data-testid="link-profile-mobile"
                    onClick={() => setMobileOpen(false)}
                  >
                    My Profile ({displayName})
                  </Link>
                  {user && !user.quizCompleted && (
                    <Link
                      href="/onboarding"
                      className="text-[14px] font-medium px-3 py-2.5 rounded-xl"
                      style={{ color: "#a78bfa" }}
                      data-testid="link-quiz-mobile"
                      onClick={() => setMobileOpen(false)}
                    >
                      Take Quiz
                    </Link>
                  )}
                  <button
                    className="text-[14px] font-medium px-3 py-2.5 rounded-xl text-left bg-transparent border-0 cursor-pointer"
                    style={{ color: "rgba(255,255,255,0.4)" }}
                    onClick={() => logout()}
                    data-testid="button-sign-out-mobile"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <button
                  className="text-[14px] font-medium px-3 py-2.5 rounded-xl text-left bg-transparent border-0 cursor-pointer"
                  style={{ color: "rgba(255,255,255,0.7)" }}
                  onClick={() => { login("/home"); setMobileOpen(false); }}
                  data-testid="button-sign-in-mobile"
                >
                  Sign In
                </button>
              )}

              <button
                className="flex items-center justify-center gap-2 mt-1 rounded-xl py-3 text-[14px] font-bold"
                style={{ background: "linear-gradient(135deg, #7c3aed, #4f46e5)", color: "white", cursor: "pointer" }}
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
