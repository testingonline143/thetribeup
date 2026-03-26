import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";

interface AuthModalContextValue {
  login: (returnTo?: string) => void;
  showAuthModal: boolean;
  closeAuthModal: () => void;
  onAuthSuccess: () => Promise<void>;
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

  const onAuthSuccess = useCallback(async () => {
    setShowAuthModal(false);
    await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
    navigate(pendingReturnTo);
  }, [queryClient, navigate, pendingReturnTo]);

  return (
    <AuthModalContext.Provider value={{ login, showAuthModal, closeAuthModal, onAuthSuccess }}>
      {children}
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const ctx = useContext(AuthModalContext);
  if (!ctx) throw new Error("useAuthModal must be used within AuthModalProvider");
  return ctx;
}
