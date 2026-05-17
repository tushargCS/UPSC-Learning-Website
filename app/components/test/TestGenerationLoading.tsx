"use client";

import { useEffect, useState } from "react";

const STEPS = [
  "Analyzing syllabus…",
  "Generating questions…",
  "Optimizing difficulty…",
  "Preparing explanations…",
] as const;

type Props = {
  progress: number;
  loadedCount: number;
  total: number;
};

function AshokaChakra() {
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 text-amber-500/90" aria-hidden>
      <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="32" cy="32" r="4" fill="currentColor" />
      {Array.from({ length: 24 }, (_, i) => (
        <line
          key={i}
          x1="32"
          y1="8"
          x2="32"
          y2="14"
          stroke="currentColor"
          strokeWidth="1.5"
          transform={`rotate(${i * 15} 32 32)`}
        />
      ))}
    </svg>
  );
}

function ParliamentSilhouette() {
  return (
    <svg viewBox="0 0 200 48" className="mx-auto h-10 w-full max-w-xs text-slate-500/80" aria-hidden>
      <path
        fill="currentColor"
        d="M20 44V28l8-8 8 8v16H20zm36 0V24l12-12 12 12v20H56zm36 0V20l16-14 16 14v24H92zM8 44h184v2H8z"
      />
      <circle cx="100" cy="10" r="6" fill="currentColor" opacity="0.5" />
    </svg>
  );
}

export function TestGenerationLoading({ progress, loadedCount, total }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const displayProgress = Math.min(100, Math.max(progress, 0));

  useEffect(() => {
    const id = window.setInterval(() => {
      setStepIndex((i) => (i + 1) % STEPS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-slate-900 via-slate-800 to-emerald-950 text-white">
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-30">
        <div className="absolute -left-20 top-20 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute -right-16 bottom-32 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-6 py-12">
        <ParliamentSilhouette />
        <div className="mt-8 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
            <AshokaChakra />
          </div>
          <div className="space-y-2 text-left text-sm text-slate-300">
            <p className="flex items-center gap-2"><span className="text-lg" aria-hidden>📚</span> UPSC Prelims mock</p>
            <p className="flex items-center gap-2"><span className="text-lg" aria-hidden>🗺️</span> Syllabus-aligned paper</p>
            <p className="flex items-center gap-2"><span className="text-lg" aria-hidden>🏛️</span> Exam-style difficulty</p>
          </div>
        </div>

        <div className="mt-12 w-full max-w-md text-center">
          <p key={stepIndex} className="animate-tab-content-in text-lg font-semibold tracking-tight text-white md:text-xl">
            {STEPS[stepIndex]}
          </p>
          <p className="mt-2 text-sm text-slate-400">
            {loadedCount > 0 ? `${loadedCount} of ${total} questions ready` : "Building your personalized test paper…"}
          </p>
        </div>

        <div className="mt-10 w-full max-w-md">
          <div className="mb-2 flex justify-between text-xs text-slate-400">
            <span>Progress</span>
            <span className="tabular-nums">{Math.round(displayProgress)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600 transition-all duration-500 ease-out"
              style={{ width: `${displayProgress}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
