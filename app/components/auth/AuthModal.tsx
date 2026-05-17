"use client";

import { useEffect } from "react";
import type { AuthModalIntent } from "./AuthModalProvider";
import { AuthPromptPanel } from "./AuthPromptPanel";

type Props = {
  open: boolean;
  intent: AuthModalIntent;
  returnTo: string;
  fullScreen: boolean;
  onClose: () => void;
};

export function AuthModal({ open, intent, returnTo, fullScreen, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const backdrop = fullScreen
    ? "bg-slate-950/75 backdrop-blur-md"
    : "bg-slate-900/50 backdrop-blur-sm";

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center p-4 ${backdrop}`}
      role="presentation"
      onClick={fullScreen ? undefined : onClose}
    >
      <div
        className="relative w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <AuthPromptPanel
          intent={intent}
          returnTo={returnTo}
          onCancel={onClose}
          onBeforeAuthNavigation={onClose}
        />
      </div>
    </div>
  );
}
