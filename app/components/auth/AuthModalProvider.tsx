"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "next-auth";
import { useSession } from "next-auth/react";
import { AuthModal } from "./AuthModal";

export type AuthModalIntent = "practice" | "test" | "content";

type OpenParams = {
  intent: AuthModalIntent;
  returnTo?: string;
  fullScreen?: boolean;
};

type AuthModalContextValue = {
  openAuthModal: (params: OpenParams) => void;
  closeAuthModal: () => void;
};

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

type AuthSummaryValue = {
  isLoggedIn: boolean;
  user: Session["user"] | null;
};

const AuthSummaryContext = createContext<AuthSummaryValue | null>(null);

export function useAuthModal(): AuthModalContextValue {
  const ctx = useContext(AuthModalContext);
  if (!ctx) {
    throw new Error("useAuthModal must be used within AuthExperienceProvider");
  }
  return ctx;
}

export function useAuthSummary(): AuthSummaryValue {
  const ctx = useContext(AuthSummaryContext);
  if (!ctx) {
    throw new Error("useAuthSummary must be used within AuthExperienceProvider");
  }
  return ctx;
}

export function AuthExperienceProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const [open, setOpen] = useState(false);
  const [intent, setIntent] = useState<AuthModalIntent>("practice");
  const [returnTo, setReturnTo] = useState("/");
  const [fullScreen, setFullScreen] = useState(false);

  const openAuthModal = useCallback((params: OpenParams) => {
    setIntent(params.intent);
    setReturnTo(params.returnTo && params.returnTo.startsWith("/") ? params.returnTo : "/");
    setFullScreen(Boolean(params.fullScreen));
    setOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (status === "authenticated") setOpen(false);
  }, [status]);

  const modalValue = useMemo(
    () => ({ openAuthModal, closeAuthModal }),
    [openAuthModal, closeAuthModal],
  );

  const summaryValue = useMemo(
    () => ({
      isLoggedIn: status === "authenticated",
      user: session?.user ?? null,
    }),
    [session?.user, status],
  );

  return (
    <AuthSummaryContext.Provider value={summaryValue}>
      <AuthModalContext.Provider value={modalValue}>
        {children}
        <AuthModal
          open={open}
          intent={intent}
          returnTo={returnTo}
          fullScreen={fullScreen}
          onClose={closeAuthModal}
        />
      </AuthModalContext.Provider>
    </AuthSummaryContext.Provider>
  );
}
