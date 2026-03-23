import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";

interface AuthModalContextValue {
  login: (returnTo?: string) => void;
  showAuthModal: boolean;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
}

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export function AuthModalProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [, navigate] = useLocation();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [pendingReturnTo, setPendingReturnTo] = useState("/home");

  const login = useCallback((returnTo = "/home") => {
    setPendingReturnTo(returnTo);
    setShowAuthModal(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setShowAuthModal(false);
  }, []);

  const handleAuthSuccess = useCallback(async () => {
    setShowAuthModal(false);
    await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    navigate(pendingReturnTo);
  }, [queryClient, navigate, pendingReturnTo]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || "Sign in failed");
    }
    await handleAuthSuccess();
  }, [handleAuthSuccess]);

  const signUp = useCallback(async (email: string, password: string, name: string) => {
    const parts = name.trim().split(" ");
    const firstName = parts[0];
    const lastName = parts.slice(1).join(" ") || undefined;
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, firstName, lastName }),
      credentials: "include",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || "Sign up failed");
    }
    await handleAuthSuccess();
  }, [handleAuthSuccess]);

  return (
    <AuthModalContext.Provider value={{ login, showAuthModal, closeAuthModal, signIn, signUp }}>
      {children}
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const ctx = useContext(AuthModalContext);
  if (!ctx) throw new Error("useAuthModal must be used within AuthModalProvider");
  return ctx;
}
