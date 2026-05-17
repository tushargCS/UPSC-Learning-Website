"use client";

import Link from "next/link";
import type { AuthModalIntent } from "./AuthModalProvider";
import { safeReturnPath, withAuthQuery } from "@/lib/safeReturnUrl";

type Props = {
  intent: AuthModalIntent;
  returnTo: string;
  onCancel?: () => void;
  /** Close overlays (e.g. global auth modal) before client navigation to login/signup */
  onBeforeAuthNavigation?: () => void;
  className?: string;
};

const copy: Record<
  AuthModalIntent,
  { title: string; body: string; signInLabel: string; secondaryLabel: string }
> = {
  practice: {
    title: "Login required",
    body: "Track your performance and practice questions with a free account.",
    signInLabel: "Sign in",
    secondaryLabel: "Get Started",
  },
  test: {
    title: "Sign in for mock tests",
    body: "Mock tests require login to save your results and sync them to your progress calendar.",
    signInLabel: "Sign in",
    secondaryLabel: "Get Started",
  },
  content: {
    title: "Login to unlock full content",
    body: "Create an account or sign in to read the full lesson, mark progress, and continue across devices.",
    signInLabel: "Sign in",
    secondaryLabel: "Get Started",
  },
};

export function AuthPromptPanel({
  intent,
  returnTo,
  onCancel,
  onBeforeAuthNavigation,
  className = "",
}: Props) {
  const c = copy[intent];
  const safe = safeReturnPath(returnTo);
  const loginHref = withAuthQuery("/login", safe);
  const signupHref = withAuthQuery("/signup", safe);

  return (
    <div
      className={`w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-8 ${className}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-prompt-title"
    >
      <h2
        id="auth-prompt-title"
        className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
      >
        {c.title}
      </h2>
      <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:mt-3">{c.body}</p>
      <div className="mt-6 flex flex-col gap-3 sm:mt-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          href={loginHref}
          onClick={() => onBeforeAuthNavigation?.()}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-5 text-base font-semibold text-primary-foreground shadow-sm ring-1 ring-primary/20 transition hover:bg-primary-hover active:scale-[0.98] sm:min-h-11 sm:text-sm"
        >
          {c.signInLabel}
        </Link>
        <Link
          href={signupHref}
          onClick={() => onBeforeAuthNavigation?.()}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border-2 border-slate-200 bg-white px-5 text-base font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] sm:min-h-11 sm:text-sm"
        >
          {c.secondaryLabel}
        </Link>
        </div>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-medium text-slate-600 transition hover:bg-slate-50 active:bg-slate-100"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </div>
  );
}
