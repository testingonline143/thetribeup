import { useState } from "react";
import { X, Eye, EyeOff } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface AuthModalProps {
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string, name: string) => Promise<void>;
}

export function AuthModal({ onClose, onSignIn, onSignUp }: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotSent, setForgotSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      if (mode === "forgot") {
        await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        setForgotSent(true);
      } else if (mode === "signin") {
        const { data, error: sbError } = await supabase.auth.signInWithPassword({ email, password });
        if (!sbError && data.session) {
          const res = await fetch("/api/auth/supabase-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ access_token: data.session.access_token }),
            credentials: "include",
          });
          if (!res.ok) {
            const d = await res.json().catch(() => ({}));
            throw new Error(d.message || "Sign in failed");
          }
          await onSignIn(email, password);
        } else {
          await onSignIn(email, password);
        }
      } else {
        if (!name.trim()) {
          setError("Please enter your name");
          setIsLoading(false);
          return;
        }
        const firstName = name.trim().split(" ")[0];
        const lastName = name.trim().split(" ").slice(1).join(" ") || undefined;
        const { data, error: sbError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { first_name: firstName, last_name: lastName } },
        });
        if (sbError) throw new Error(sbError.message);
        if (data.session) {
          const res = await fetch("/api/auth/supabase-login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ access_token: data.session.access_token }),
            credentials: "include",
          });
          if (!res.ok) {
            const d = await res.json().catch(() => ({}));
            throw new Error(d.message || "Registration failed");
          }
          await onSignUp(email, password, name);
        } else {
          await onSignUp(email, password, name);
        }
      }
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const inputStyle = {
    background: "rgba(255,255,255,0.05)",
    border: "1px solid rgba(255,255,255,0.1)",
    color: "#FAFAFA",
  };

  const headings = {
    signin: { title: "Welcome back", sub: "Sign in to your account" },
    signup: { title: "Join the community", sub: "Create your free account" },
    forgot: { title: "Reset Password", sub: "We'll email you a link to set a new password." },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
      <div
        className="relative w-full max-w-sm rounded-2xl p-6 shadow-2xl"
        style={{ background: "#18181B", border: "1px solid rgba(255,255,255,0.08)" }}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1 transition-opacity"
          style={{ color: "rgba(255,255,255,0.4)" }}
          data-testid="button-close-auth-modal"
        >
          <X size={20} />
        </button>

        <div className="mb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-2 h-2 rounded-full" style={{ background: "var(--terra)" }} />
            <span className="text-sm font-bold" style={{ color: "var(--terra)" }}>TribeUp</span>
          </div>
          <h2 className="text-xl font-bold mb-1" style={{ color: "#FAFAFA" }}>
            {headings[mode].title}
          </h2>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.45)" }}>
            {headings[mode].sub}
          </p>
        </div>

        {/* ── Forgot password — sent confirmation ── */}
        {mode === "forgot" && forgotSent ? (
          <div className="text-center space-y-4">
            <div className="text-4xl">📬</div>
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.6)" }}>
              We sent a reset link to <strong className="text-white">{email}</strong>. Check your inbox.
            </p>
            <button
              onClick={() => { setMode("signin"); setForgotSent(false); setError(null); }}
              className="text-xs underline"
              style={{ color: "var(--terra)" }}
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "rgba(255,255,255,0.5)" }}>
                  Your Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="What should we call you?"
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                  style={inputStyle}
                  required
                  data-testid="input-signup-name"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: "rgba(255,255,255,0.5)" }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                style={inputStyle}
                required
                data-testid="input-email"
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold" style={{ color: "rgba(255,255,255,0.5)" }}>
                    Password
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => { setMode("forgot"); setError(null); }}
                      className="text-xs font-semibold underline underline-offset-2"
                      style={{ color: "var(--terra)" }}
                      data-testid="link-forgot-password"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder={mode === "signup" ? "At least 6 characters" : "Your password"}
                    className="w-full rounded-xl px-4 py-3 pr-10 text-sm outline-none transition-all"
                    style={inputStyle}
                    required
                    minLength={mode === "signup" ? 6 : undefined}
                    data-testid="input-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: "rgba(255,255,255,0.35)" }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs rounded-lg px-3 py-2" style={{ background: "rgba(239,68,68,0.1)", color: "#f87171", border: "1px solid rgba(239,68,68,0.2)" }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="mt-1 w-full rounded-xl py-3 text-sm font-bold text-black transition-opacity disabled:opacity-50"
              style={{ background: "var(--terra)", boxShadow: "0 4px 20px rgba(0,0,0,0.5)" }}
              data-testid="button-auth-submit"
            >
              {isLoading
                ? "Please wait..."
                : mode === "signin" ? "Sign In"
                : mode === "signup" ? "Create Account"
                : "Send Reset Link"}
            </button>
          </form>
        )}

        {!forgotSent && (
          <div className="mt-4 text-center">
            {mode === "forgot" ? (
              <button
                onClick={() => { setMode("signin"); setError(null); }}
                className="text-xs transition-opacity underline"
                style={{ color: "rgba(255,255,255,0.4)" }}
              >
                Back to Sign In
              </button>
            ) : (
              <button
                onClick={() => { setMode(m => m === "signin" ? "signup" : "signin"); setError(null); }}
                className="text-xs transition-opacity underline"
                style={{ color: "rgba(255,255,255,0.4)" }}
                data-testid="button-toggle-auth-mode"
              >
                {mode === "signin" ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
