"use client";

import Link from "next/link";

type Props = {
  hasNext: boolean;
  onNextTopic: () => void;
  isAuthed: boolean;
  loginHref: string;
};

export function BottomNavigation({ hasNext, onNextTopic, isAuthed, loginHref }: Props) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 md:px-6">
      {!isAuthed ? (
        <div className="pointer-events-auto max-w-3xl rounded-xl border border-slate-200/90 bg-slate-50/95 px-3 py-2 text-center text-xs text-slate-600 shadow-sm backdrop-blur-sm">
          <Link
            href={loginHref}
            className="font-semibold text-indigo-700 underline-offset-2 hover:underline"
          >
            Sign in
          </Link>{" "}
          to save your progress when you finish a topic or use Next Topic.
        </div>
      ) : null}
      <div
        className={`pointer-events-auto flex w-full max-w-3xl items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-md transition-shadow duration-200 ${
          isAuthed
            ? "border-slate-200/90 bg-white/95"
            : "border-slate-200/80 bg-slate-50/95"
        }`}
      >
        <Link
          href="/"
          className="inline-flex min-h-10 items-center justify-center rounded-xl px-4 text-sm font-semibold text-slate-700 transition-colors duration-200 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          Back to Dashboard
        </Link>
        {hasNext ? (
          <button
            type="button"
            onClick={onNextTopic}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          >
            Next Topic
          </button>
        ) : (
          <span className="text-right text-xs font-medium text-slate-500">Last topic in this subject</span>
        )}
      </div>
    </div>
  );
}
