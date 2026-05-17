"use client";

import type { TopicProgressStatus } from "@/lib/topicProgressStatus";

type Props = { status: TopicProgressStatus; className?: string };

export function TopicStatusIcon({ status, className = "" }: Props) {
  if (status === "completed") {
    return (
      <span
        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 ${className}`}
        title="Completed"
      >
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  if (status === "in_progress") {
    return (
      <span
        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-indigo-400 bg-indigo-50 text-indigo-600 ${className}`}
        title="In progress"
      >
        <span className="h-2 w-2 rounded-full bg-indigo-500" />
      </span>
    );
  }
  return (
    <span
      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-400 ${className}`}
      title="Not started"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
    </span>
  );
}
