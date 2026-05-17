"use client";

type Props = { className?: string };

/** Sidebar icon for guests: progress is not tracked until login. */
export function GuestTopicStatusIcon({ className = "" }: Props) {
  return (
    <span
      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300/90 bg-slate-100 text-slate-500 ${className}`}
      title="Sign in to track progress"
    >
      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" strokeLinecap="round" />
      </svg>
    </span>
  );
}
