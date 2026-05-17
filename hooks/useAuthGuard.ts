"use client";

import { useCallback, useMemo } from "react";
import { useSession } from "next-auth/react";
import { useAuthModal } from "@/app/components/auth/AuthModalProvider";

export type AuthGuardAction = "preview" | "practice" | "test" | "content";

/**
 * Soft / hard gating by action type. "preview" never prompts auth.
 * Others call `ensureOrPrompt` → opens auth modal when logged out.
 */
export function useAuthGuard(actionType: AuthGuardAction) {
  const { data: session, status } = useSession();
  const { openAuthModal } = useAuthModal();

  const isLoggedIn = status === "authenticated";
  const isLoading = status === "loading";
  const user = session?.user ?? null;

  const ensureOrPrompt = useCallback(
    (opts?: { returnTo?: string }): boolean => {
      if (actionType === "preview") return true;
      if (status === "loading") return false;
      if (status === "authenticated") return true;

      const returnTo = opts?.returnTo ?? "/";

      if (actionType === "test") {
        openAuthModal({ intent: "test", returnTo, fullScreen: true });
        return false;
      }
      if (actionType === "practice") {
        openAuthModal({ intent: "practice", returnTo, fullScreen: false });
        return false;
      }
      openAuthModal({ intent: "content", returnTo, fullScreen: false });
      return false;
    },
    [actionType, status, openAuthModal],
  );

  return useMemo(
    () => ({
      isLoggedIn,
      isLoading,
      user,
      status,
      ensureOrPrompt,
    }),
    [isLoggedIn, isLoading, user, status, ensureOrPrompt],
  );
}
