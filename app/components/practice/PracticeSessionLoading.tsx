"use client";

import { useEffect, useState } from "react";

const MESSAGES_HYBRID = [
  "Generating smart questions for you…",
  "Mixing AI + practice bank…",
  "Tuning questions to your topic…",
];

const MESSAGES_BANK = [
  "Loading your practice session…",
  "Fetching questions from the bank…",
  "Almost ready…",
];

type Props = {
  variant: "hybrid" | "bank";
  /** Shown after 20s while still loading */
  showSlowHint: boolean;
};

function SkeletonOptionRow() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3.5">
      <div className="mt-0.5 h-6 w-6 shrink-0 rounded-full bg-slate-200/90 animate-practice-skeleton-pulse" />
      <div className="flex-1 space-y-2 pt-0.5">
        <div className="h-3.5 w-[92%] max-w-md rounded-md bg-slate-200/90 animate-practice-skeleton-pulse" />
        <div className="h-3.5 w-[70%] max-w-sm rounded-md bg-slate-200/80 animate-practice-skeleton-pulse" />
      </div>
    </div>
  );
}

function SkeletonQuestionBlock() {
  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-card md:p-6">
      <div className="space-y-3">
        <div className="h-4 w-full max-w-lg rounded-md bg-slate-200/90 animate-practice-skeleton-pulse" />
        <div className="h-4 w-[88%] max-w-md rounded-md bg-slate-200/85 animate-practice-skeleton-pulse" />
        <div className="h-4 w-[55%] max-w-xs rounded-md bg-slate-200/80 animate-practice-skeleton-pulse" />
      </div>
      <div className="mt-6 space-y-2.5">
        <SkeletonOptionRow />
        <SkeletonOptionRow />
        <SkeletonOptionRow />
        <SkeletonOptionRow />
      </div>
    </div>
  );
}

export function PracticeSessionLoading({ variant, showSlowHint }: Props) {
  const messages = variant === "hybrid" ? MESSAGES_HYBRID : MESSAGES_BANK;
  const [msgIndex, setMsgIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setMsgIndex((i) => (i + 1) % messages.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, [messages.length]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-emerald-50/30">
      <div className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 p-6 shadow-card backdrop-blur-sm md:p-8">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 overflow-hidden rounded-t-2xl bg-slate-100">
            <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-emerald-400/40 via-emerald-500 to-emerald-400/40 animate-practice-shimmer" />
          </div>

          <div className="relative mt-2">
            <p
              key={msgIndex}
              className="text-center text-lg font-semibold tracking-tight text-slate-800 md:text-xl"
            >
              {messages[msgIndex]}
            </p>
            <p className="mx-auto mt-3 max-w-md text-center text-sm leading-relaxed text-slate-500">
              {variant === "hybrid" ? (
                <>
                  Hang tight — we&apos;re assembling MCQs.{" "}
                  <span className="font-medium text-slate-600">This may take 30–60 seconds ⏳</span> when AI is
                  involved.
                </>
              ) : (
                "Pulling questions from your bank. This is usually quick."
              )}
            </p>

            {showSlowHint ? (
              <p className="mx-auto mt-4 max-w-md rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-center text-sm font-medium text-amber-950">
                {variant === "hybrid"
                  ? "Still working… AI is taking longer than usual. Thanks for your patience."
                  : "Still working… This is taking longer than usual."}
              </p>
            ) : null}
          </div>

          <div className="mt-10 space-y-5">
            <SkeletonQuestionBlock />
            <SkeletonQuestionBlock />
            <div className="hidden sm:block">
              <SkeletonQuestionBlock />
            </div>
            <div className="hidden md:block">
              <SkeletonQuestionBlock />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
